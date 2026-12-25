/**
 * WEB LUYỆN ĐỀ VẬT LÝ — MÁY CHỦ (Google Apps Script + Google Sheets)
 *
 * Cách cài đặt: xem README.md, mục "Bước 1 — Cài máy chủ".
 * Tóm tắt: tạo 1 Google Sheet mới → Tiện ích mở rộng → Apps Script → dán toàn bộ file này
 * → chạy hàm setup() → Triển khai → Ứng dụng web (Execute as: Me, Who has access: Anyone).
 *
 * Mọi dữ liệu nằm trong file Google Sheet:
 *   HocSinh  — danh sách học sinh (mã, họ tên, lớp, ngày sinh → PIN, email Google)
 *   DeThi    — thông tin các đề
 *   CauHoi   — câu hỏi + đáp án + lời giải (KHÔNG bao giờ gửi đáp án cho học sinh trước khi nộp)
 *   KetQua   — mỗi lần nộp bài là 1 dòng: họ tên, lớp, đề, điểm, thời gian, nhận xét…
 *   CaiDat   — cài đặt (mật khẩu quản trị, email giáo viên, Google Client ID, id kho câu hỏi…)
 *   LuyenTap       — pool luyện tập (Pha 4): câu chép từ kho, cột "Bật" CO/KHONG; không bao giờ xóa hàng
 *   KetQuaLuyenTap — mỗi bài luyện tập nộp là 1 dòng (không vào bảng xếp hạng / bảng điểm)
 *   SoTay, CongThuc — sổ tay cá nhân (Pha 7)
 *   SoatCau        — dấu soát câu của giáo viên (Pha 8): Đã soát / Cần sửa, kèm chữ ký nội dung
 *   BaoLoiCau      — học sinh báo lỗi câu (Pha 8)
 *   CuonLich       — cuốn lịch của từng em: trang trí và ghi chú (Pha 23), tự tạo khi có em lưu lần đầu
 *
 * Ngân hàng câu hỏi (Pha 2) nằm ở file Google Sheet RIÊNG "KHO CÂU HỎI VẬT LÝ" (id trong CaiDat → KHO_CAU_HOI_ID).
 * Máy chủ chỉ ĐỌC kho và thư mục hình của kho; câu được chọn được chép sang CauHoi, hình được chép sang thư mục web.
 */

var APP_VERSION = '1.25.0';
/** Tính năng máy chủ này hỗ trợ. Giao diện bật/tắt nút theo danh sách này (không so số phiên bản). */
var FEATURES = ['changePin', 'goal', 'bootstrap', 'cache', 'bank', 'practice', 'notebook', 'review', 'reportQ', 'shuffleOptions', 'leaveCount', 'takenCount', 'xp', 'nhiemVu', 'chuoi', 'nhom', 'huyHieu', 'loaiDe', 'hoiDap', 'thuongDiem', 'nuocRut', 'thuThach', 'suaCau', 'chuoiDung', 'deDanh', 'cuonLich'];
var TZ = 'Asia/Ho_Chi_Minh';

var SCHEMA = {
  HocSinh: [
    ['id', 'Mã HS'], ['hoTen', 'Họ tên'], ['lop', 'Lớp'], ['ngaySinh', 'Ngày sinh'],
    ['pin', 'PIN riêng'], ['email', 'Email Google'], ['trangThai', 'Trạng thái'], ['ngayTao', 'Ngày tạo'],
    // Pha 15: biệt danh (ô trống = máy gán biệt danh ghép theo mã HS)
    ['bietDanh', 'Biệt danh'], ['bietDanhDoi', 'Ngày đổi biệt danh'], ['bietDanhKhoa', 'Khóa biệt danh']
  ],
  DeThi: [
    ['id', 'Mã đề'], ['tieuDe', 'Tên đề'], ['lop', 'Dành cho lớp'], ['moTa', 'Mô tả'],
    ['thoiGian', 'Thời gian (phút)'], ['trangThai', 'Trạng thái'], ['batDau', 'Mở lúc'], ['ketThuc', 'Đóng lúc'],
    ['soLanLam', 'Số lần làm tối đa'], ['hienLoiGiai', 'Hiện lời giải'], ['tronCau', 'Trộn câu'],
    ['ngayTao', 'Ngày tạo'], ['capNhat', 'Cập nhật'],
    // Pha 9: thêm ở cuối (ô trống = KHONG)
    ['tronPA', 'Trộn phương án'],
    // Pha 15: KIEM_TRA (ô trống) / THI_DUA / LUYEN_TAP
    ['loaiDe', 'Loại đề'],
    // Pha 15 (chốt sau báo cáo): giờ thầy bấm Đóng đề; xóa khi mở lại. Bảng Kiểm tra tính từ giờ này nếu sớm hơn Đóng lúc
    ['dongLuc', 'Thầy đóng lúc']
  ],
  CauHoi: [
    ['examId', 'Mã đề'], ['stt', 'STT'], ['phan', 'Phần'], ['loai', 'Loại'], ['noiDung', 'Nội dung'],
    ['hinhAnh', 'Hình ảnh'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['dapAn', 'Đáp án'],
    ['diem', 'Điểm'], ['saiSo', 'Sai số'], ['chuDe', 'Chủ đề'], ['mucDo', 'Mức độ'], ['loiGiai', 'Lời giải'],
    // Pha 2: thêm ở cuối (câu nhập tay để trống)
    ['maKho', 'Mã câu kho'], ['chuong', 'Chương'], ['bai', 'Bài'], ['mucDoY', 'Mức độ từng ý'], ['nguon', 'Nguồn']
  ],
  KetQua: [
    ['nopLuc', 'Nộp lúc'], ['hoTen', 'Họ tên'], ['lop', 'Lớp'], ['tieuDe', 'Đề'],
    ['diem', 'Điểm (thang 10)'], ['mucTieu', 'Mục tiêu'], ['diemGoc', 'Điểm gốc'], ['diemToiDa', 'Điểm tối đa'],
    ['soCauDung', 'Số câu đúng'], ['tongCau', 'Tổng số câu'], ['thoiGianLam', 'Thời gian làm'],
    ['nhanXet', 'Nhận xét'], ['id', 'Mã bài'], ['studentId', 'Mã HS'], ['examId', 'Mã đề'],
    ['batDauLuc', 'Bắt đầu lúc'], ['thoiGianGiay', 'Số giây'], ['ghiChu', 'Ghi chú'], ['chiTiet', 'Chi tiết (JSON)'],
    // Pha 9: thêm ở cuối (bài nộp từ trang cũ / máy chủ cũ để trống)
    ['roiTrang', 'Số lần rời trang'], ['roiTrangGiay', 'Giây rời trang']
  ],
  CaiDat: [['khoa', 'Khóa'], ['giaTri', 'Giá trị'], ['ghiChu', 'Ghi chú']],
  // Pha 4: hai trang tính mới (setup() tạo; lần ghi đầu cũng tự tạo)
  LuyenTap: [
    ['maKho', 'Mã câu kho'], ['lop', 'Lớp'], ['chuong', 'Chương'], ['bai', 'Bài'], ['loai', 'Loại'], ['phan', 'Phần'],
    ['mucDo', 'Mức độ'], ['noiDung', 'Nội dung'], ['hinhAnh', 'Hình ảnh'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'],
    ['dapAn', 'Đáp án'], ['saiSo', 'Sai số'], ['loiGiai', 'Lời giải'], ['bat', 'Bật'], ['capNhat', 'Cập nhật']
  ],
  KetQuaLuyenTap: [
    ['nopLuc', 'Nộp lúc'], ['hoTen', 'Họ tên'], ['lop', 'Lớp'], ['tieuDe', 'Đề'],
    ['diem', 'Điểm (thang 10)'], ['mucTieu', 'Mục tiêu'], ['diemGoc', 'Điểm gốc'], ['diemToiDa', 'Điểm tối đa'],
    ['soCauDung', 'Số câu đúng'], ['tongCau', 'Tổng số câu'], ['thoiGianLam', 'Thời gian làm'],
    ['nhanXet', 'Nhận xét'], ['id', 'Mã bài'], ['studentId', 'Mã HS'], ['examId', 'Mã đề'],
    ['batDauLuc', 'Bắt đầu lúc'], ['thoiGianGiay', 'Số giây'], ['ghiChu', 'Ghi chú'], ['chiTiet', 'Chi tiết (JSON)'],
    ['kieu', 'Kiểu']
  ],
  // Pha 7: sổ tay cá nhân — SoTay chỉ lưu thứ học sinh nhập (loại lỗi tự chọn, ghi chú); CongThuc do giáo viên nhập
  SoTay: [
    ['studentId', 'Mã HS'], ['key', 'Khóa câu'], ['loai', 'Loại lỗi'], ['nguon', 'Nguồn'], ['chiTiet', 'Chi tiết lỗi (JSON)'],
    ['ghiChu', 'Ghi chú'], ['capNhat', 'Cập nhật'],
    // Pha 10: thêm ở cuối — dấu đã thưởng XP cho câu này (JSON {g:1, k:"vang"|"xanh"})
    ['xp', 'Đã thưởng XP']
  ],
  CongThuc: [
    ['bai', 'Mã bài'], ['ten', 'Tên công thức'], ['congThuc', 'Công thức'], ['tenGoiNho', 'Tên gợi nhớ'],
    ['phamVi', 'Phạm vi áp dụng'], ['dauHieu', 'Dấu hiệu sử dụng'], ['bat', 'Bật'],
    ['chuThich', 'Chú thích'] // giải thích từng đại lượng và đơn vị, cách nhau dấu chấm phẩy; kí hiệu đặt trong $…$
  ],
  // Pha 8: soát câu — mỗi mã câu tối đa 1 hàng (trạng thái rỗng = đã bỏ dấu); file kho không bao giờ bị ghi
  SoatCau: [
    ['ma', 'Mã câu'], ['ky', 'Chữ ký'], ['trangThai', 'Trạng thái'], ['ghiChu', 'Ghi chú'], ['nguoi', 'Người soát'], ['capNhat', 'Cập nhật']
  ],
  BaoLoiCau: [
    ['khoa', 'Khóa câu'], ['maKho', 'Mã câu kho'], ['examId', 'Mã đề'], ['stt', 'STT'], ['studentId', 'Mã HS'],
    ['lyDo', 'Lý do'], ['ghiChu', 'Ghi chú'], ['luc', 'Lúc'], ['xuLy', 'Xử lý']
  ],
  // Pha 10: thành tích — mỗi học sinh tối đa 1 hàng (tóm tắt + bộ đếm ngày/tuần); pha sau thêm cột ở cuối
  ThanhTich: [
    ['studentId', 'Mã HS'], ['nhanVat', 'Nhân vật'], ['xp', 'Tổng XP'], ['ngay', 'Ngày'], ['xpNgay', 'XP trong ngày'],
    ['demNgay', 'Bộ đếm ngày (JSON)'], ['tuan', 'Tuần (thứ Hai)'], ['xpTuan', 'XP tuần này'], ['xpTuanTruoc', 'XP tuần trước'], ['capNhat', 'Cập nhật'],
    ['nhiemVu', 'Nhiệm vụ (JSON)'], // Pha 11
    // Pha 12: chuỗi ngày học
    ['chuoi', 'Chuỗi hiện tại'], ['chuoiMax', 'Kỷ lục chuỗi'], ['ngayHoc', 'Ngày học cuối'], ['lichHoc', 'Lịch học (JSON)'],
    ['theGiu', 'Thẻ giữ lửa còn'], ['tuanThe', 'Tuần đã phát thẻ'], ['chuoiMat', 'Chuỗi vừa tắt lửa (JSON)'],
    // Pha 13: nhóm học
    ['nhom', 'Mã nhóm'], ['nhomDoi', 'Tuần đổi nhóm gần nhất'], ['tuanNhom', 'Đếm tuần nhóm (JSON)'],
    // Pha 14: huy hiệu (đã mở, bộ đếm, chọn trưng)
    ['huyHieu', 'Huy hiệu (JSON)'],
    // Pha 16: lần cuối em xem hỏi đáp của nhóm (thông báo trang chủ, chấm đỏ)
    ['hdXem', 'Xem hỏi đáp lúc'],
    // Pha 17: nền tên đã mở / đang chọn, em tự ẩn tên khỏi vinh danh
    ['nenTen', 'Nền tên (JSON)'],
    // Pha 18: nước rút (kỳ đang theo, bài hôm nay, lộ trình đã giao, màu chương lúc bắt đầu)
    ['nuocRut', 'Nước rút (JSON)'],
    // Pha 19: mốc tháng đã nhận, tem tháng, phần góp cho thử thách lớp, thử thách đã nhận thưởng
    ['thuThach', 'Thử thách (JSON)'],
    // Pha 23: ngày học của từng tháng (lichHoc chỉ giữ 42 ngày) và bậc tranh lịch đã mở
    ['thangHoc', 'Ngày học theo tháng (JSON)']
  ],
  // Pha 23: cuốn lịch — mỗi em 1 hàng; để riêng vì ThanhTich được đọc ở rất nhiều chỗ. Ghi chú chỉ trả cho chính em đó
  CuonLich: [
    ['studentId', 'Mã HS'], ['trangTri', 'Trang trí (JSON)'], ['ghiChu', 'Ghi chú (JSON)'], ['capNhat', 'Cập nhật']
  ],
  // Pha 10: nhật ký cộng XP — chỉ ghi thêm; luồng học sinh không đọc trang này
  NhatKyXP: [
    ['luc', 'Lúc'], ['studentId', 'Mã HS'], ['ma', 'Loại'], ['nguon', 'Nguồn'], ['xp', 'XP'], ['ghiChu', 'Ghi chú']
  ],
  // Pha 10: câu thoại nhân vật — giáo viên sửa trực tiếp
  LoiThoai: [
    ['huong', 'Hướng'], ['tinhHuong', 'Tình huống'], ['cau', 'Câu thoại'], ['bat', 'Bật']
  ],
  // Pha 12: lời nhắc giáo viên gửi học sinh — chỉ ghi thêm (trừ cột daXem); không chứa email, PIN, tên giáo viên
  LoiNhac: [
    ['id', 'Mã'], ['luc', 'Lúc gửi'], ['studentId', 'Mã HS'], ['lyDo', 'Mã lý do'], ['noiDung', 'Lời nhắc'], ['kenh', 'Kênh'], ['daXem', 'Lúc em bấm ×']
  ],
  // Pha 13: nhóm học — thành viên ở cột `nhom` của ThanhTich; không có điểm, PIN, email
  Nhom: [
    ['id', 'Mã nhóm'], ['ten', 'Tên nhóm'], ['lop', 'Lớp'], ['ma', 'Mã mời'], ['taoLuc', 'Tạo lúc'], ['taoBoi', 'Tạo bởi'],
    ['chuoi', 'Lửa nhóm'], ['chuoiMax', 'Kỷ lục lửa nhóm'], ['ngayDat', 'Ngày đạt cuối'], ['mucTieu', 'Mục tiêu tuần (JSON)'], ['capNhat', 'Cập nhật'],
    ['doiNgay', 'Ngày đổi thành viên']
  ],
  // Pha 13: cổ vũ giữa bạn cùng nhóm — chỉ 4 câu có sẵn
  CoVu: [
    ['id', 'Mã'], ['luc', 'Lúc'], ['tu', 'Từ (mã HS)'], ['den', 'Đến (mã HS)'], ['nhom', 'Mã nhóm'], ['loai', 'Câu'], ['daXem', 'Lúc em xem']
  ],
  // Pha 14: danh mục huy hiệu — giáo viên sửa biểu tượng, tên, mô tả, tắt (điều kiện mở nằm trong code)
  HuyHieu: [
    ['ma', 'Mã'], ['bieuTuong', 'Biểu tượng'], ['ten', 'Tên'], ['moTa', 'Cách mở'], ['bat', 'Bật']
  ],
  // Pha 16: hỏi đáp trong nhóm — mỗi hàng một lời hỏi (cha trống) hoặc một lời giảng; ảnh là file Drive KHÔNG chia sẻ
  HoiDap: [
    ['id', 'Mã'], ['luc', 'Lúc'], ['nhom', 'Mã nhóm'], ['tu', 'Từ (mã HS / GV)'], ['cha', 'Mã câu hỏi gốc'],
    ['cau', 'Khóa câu'], ['ref', 'Vị trí câu (JSON)'], ['noiDung', 'Nội dung'], ['anh', 'Ảnh (mã file)'],
    ['trangThai', 'Trạng thái'], ['theoDoi', 'Bạn cũng chưa hiểu (JSON)'], ['hieu', 'Bạn đã hiểu (JSON)'], ['thuong', 'Lời giảng được XP'],
    ['chuaHieu', 'Vẫn chưa hiểu lúc'], ['baoCao', 'Báo cáo (JSON)'], ['an', 'Ẩn'], ['capNhat', 'Cập nhật']
  ],
  // Pha 16: phòng học chung — hẹn giờ cả nhóm làm một đề chung; bài làm ở KetQuaLuyenTap (Kiểu PHONG, Mã đề = mã phòng)
  NhomPhong: [
    ['id', 'Mã phòng'], ['nhom', 'Mã nhóm'], ['taoBoi', 'Hẹn bởi'], ['taoLuc', 'Hẹn lúc'], ['gio', 'Giờ làm'],
    ['kieu', 'Kiểu'], ['bai', 'Bài'], ['tieuDe', 'Tên đề'], ['qids', 'Câu (JSON)'], ['phut', 'Số phút'],
    ['nhanLoi', 'Nhận lời (JSON)'], ['trangThai', 'Trạng thái'], ['thuong', 'Đã thưởng (JSON)']
  ],
  // Pha 17: thưởng điểm thi cao — chỉ ghi thêm (trừ cột trangThai). muc: DINH | BUT_PHA | XET (đề đã xét Đỉnh). Không PIN, email, họ tên
  ThuongDiem: [
    ['id', 'Mã'], ['luc', 'Lúc'], ['examId', 'Mã đề'], ['studentId', 'Mã HS'], ['ketQuaId', 'Mã bài'], ['muc', 'Mức'],
    ['lyDo', 'Lý do / điểm cũ'], ['diem', 'Điểm'], ['hang', 'Hạng lớp'], ['soLop', 'Số bài của lớp'], ['lop', 'Lớp'],
    ['het', 'Hết vinh danh'], ['trangThai', 'Trạng thái'], ['ghiChu', 'Ghi chú']
  ],
  // Pha 18: kỳ thi giáo viên khai báo (nước rút bật khi còn ≤ số ngày nước rút)
  KyThi: [
    ['id', 'Mã'], ['ten', 'Tên kỳ thi'], ['ngay', 'Ngày thi'], ['lop', 'Lớp / khối áp dụng'], ['soNgay', 'Số ngày nước rút'],
    ['bat', 'Bật'], ['taoLuc', 'Tạo lúc']
  ],
  // Pha 18: đề thi thử hằng tuần — mỗi tuần mỗi khối một dòng; bài làm ở KetQuaLuyenTap (Kiểu THI_THU, Mã đề = mã này)
  ThiThu: [
    ['id', 'Mã đề'], ['tuan', 'Tuần (thứ Hai)'], ['khoi', 'Khối'], ['kyThiId', 'Mã kỳ thi'], ['qids', 'Câu (JSON)'],
    ['thieu', 'Thiếu (JSON)'], ['boCau', 'Câu thầy bỏ (JSON)'], ['taoLuc', 'Ghép lúc']
  ],
  // Pha 19: thử thách lớp do giáo viên mở — phần góp của từng em nằm ở ThanhTich
  ThuThach: [
    ['id', 'Mã'], ['lop', 'Lớp'], ['loai', 'Loại'], ['muc', 'Mốc'], ['tu', 'Từ ngày'], ['den', 'Đến ngày'], ['siSo', 'Sĩ số lúc mở'],
    ['loiHua', 'Lời hứa của thầy'], ['trangThai', 'Trạng thái'], ['datLuc', 'Đạt lúc'], ['taoLuc', 'Mở lúc']
  ]
};
/** Trang tính có thể chưa có trên Sheet cũ: đọc thì coi như rỗng, ghi lần đầu thì tự tạo (00-quy-trinh §6.3). */
var OPTIONAL_SHEETS = ['LuyenTap', 'KetQuaLuyenTap', 'SoTay', 'CongThuc', 'SoatCau', 'BaoLoiCau', 'ThanhTich', 'NhatKyXP', 'LoiThoai', 'LoiNhac', 'Nhom', 'CoVu', 'HuyHieu', 'HoiDap', 'NhomPhong', 'ThuongDiem', 'KyThi', 'ThiThu', 'ThuThach', 'CuonLich'];
/** Định dạng số của trang kết quả (setup và lần tạo tự động áp như nhau cho KetQua và KetQuaLuyenTap). */
var RESULT_NUMBER_FORMATS = [['diem', '0.00'], ['diemGoc', '0.00'], ['diemToiDa', '0.00'], ['soCauDung', '0'], ['tongCau', '0'], ['thoiGianGiay', '0']];

var DEFAULT_SETTINGS = [
  ['TEN_UNG_DUNG', 'Luyện đề Vật lý', 'Tên hiển thị trên web'],
  ['TEN_GIAO_VIEN', '', 'Tên giáo viên (chỉ dùng nội bộ, không hiển thị trên trang học sinh)'],
  ['GOOGLE_CLIENT_ID', '', 'OAuth Client ID để đăng nhập bằng Google (xem README). Để trống = tắt đăng nhập Google'],
  ['EMAIL_GIAO_VIEN', '', 'Email Google được vào trang quản trị (nhiều email cách nhau dấu phẩy)'],
  ['MAT_KHAU_QUAN_TRI', function () { return randomPassword_(); }, 'Mật khẩu vào trang quản trị (luôn dùng được, kể cả khi chưa cài Google)'],
  ['HIEN_BANG_XEP_HANG', 'CO', 'CO = học sinh xem được bảng xếp hạng; KHONG = ẩn'],
  ['BXH_AN_TEN', 'KHONG', 'CO = bảng xếp hạng chỉ hiện tên viết tắt (VD: Nguyễn V. A)'],
  ['GUI_EMAIL_KHI_NOP', 'KHONG', 'CO = gửi email báo kết quả cho giáo viên mỗi khi có bài nộp'],
  ['CHO_LIEN_KET_GOOGLE', 'CO', 'CO = học sinh tự liên kết tài khoản Google (sau khi xác minh bằng PIN)'],
  ['KHO_CAU_HOI_ID', '', 'Id (hoặc đường link) file Google Sheet "KHO CÂU HỎI VẬT LÝ". Để trống = tắt Ngân hàng câu hỏi'],
  ['THU_MUC_HINH_KHO_ID', '', 'Id (hoặc link) thư mục "02. HÌNH VẼ" của kho. Để trống = tìm hình theo tên file trên toàn Drive (chậm hơn)'],
  ['CHO_LUYEN_TAP', 'KHONG', 'CO = học sinh dùng được mục Luyện tập (câu trong trang tính LuyenTap); KHONG = tắt'],
  ['LUYEN_NHANH', '7,1,2,10', 'Đề nhanh theo bài: số câu Phần I, Phần II, Phần III, số phút'],
  ['BAT_SO_TAY', 'CO', 'CO = học sinh dùng được mục Sổ tay (câu đã sai, phân loại lỗi); KHONG = tắt'],
  ['TU_KHOA_DOC_SAI', 'không;sai;đúng;chỉ;luôn;ít nhất;nhiều nhất;tối đa;tối thiểu;bỏ qua;ban đầu;từ trạng thái nghỉ;ngay sau;ngay trước;độ lớn;gần nhất;làm tròn;đơn vị;lấy g =',
    'Sổ tay: từ khóa dễ đọc sai, cách nhau dấu ;'],
  ['TU_KHOA_CAN_SOAT', 'CẦN GV KIỂM TRA; thầy kiểm tra giúp; Chưa tách được phương án',
    'Soát câu: cụm chữ trong Lời giải hoặc "Ghi chú phân loại" của kho cần giáo viên kiểm tra, cách nhau dấu ;'],
  ['CHO_BAO_LOI', 'CO', 'CO = học sinh được bấm "Báo lỗi câu này" khi xem đáp án (tối đa 10 lần/ngày/em); KHONG = tắt'],
  ['CHO_THANH_TICH', 'KHONG', 'CO = học sinh thấy XP, nhân vật đồng hành, mục Thành tích; KHONG = ẩn (XP vẫn được tính âm thầm)'],
  ['XP_TOI_DA_NGAY', '250', 'Thành tích: số XP tối đa một học sinh nhận được mỗi ngày'],
  ['CHO_NHIEM_VU', 'CO', 'Pha 11: CO = mỗi ngày học sinh có tối đa 3 nhiệm vụ theo điểm yếu (cần CHO_THANH_TICH = CO); KHONG = tắt'],
  ['CHUOI_NGAY_NGHI', '', 'Pha 12: ngày nghỉ chung, không tính là lỡ chuỗi. Cách nhau dấu phẩy, khoảng ngày dùng gạch nối. VD: 20/11/2026, 05/02/2027-12/02/2027'],
  ['NHAC_SAU_NGAY', '3', 'Pha 12: học sinh chưa học từ ngần này ngày trở lên thì vào danh sách Cần nhắc (2–14)'],
  ['NHAC_XP_TUAN', '50', 'Pha 12: XP tuần trước dưới mức này thì vào danh sách Cần nhắc (0 = không xét)'],
  ['NHAC_MAT_CHUOI', '5', 'Pha 12: chuỗi vừa tắt lửa (trong 7 ngày) dài từ ngần này ngày trở lên thì vào danh sách Cần nhắc'],
  ['CHO_NHOM', 'CO', 'Pha 13: CO = học sinh có mục Nhóm học (cần bật Thành tích); KHONG = tắt'],
  ['NHOM_TU_LAP', 'CO', 'Pha 13: CO = học sinh tự lập nhóm / vào nhóm bằng mã mời; KHONG = chỉ giáo viên xếp nhóm'],
  ['NHOM_XP_TUAN', '30', 'Pha 13: XP thưởng mỗi em khi nhóm đạt mục tiêu tuần (em phải có góp; ngoài trần ngày)'],
  ['CHO_HUY_HIEU', 'CO', 'Pha 14: CO = học sinh thấy Huy hiệu (cần bật Thành tích); KHONG = ẩn (huy hiệu vẫn được ghi âm thầm). Sửa tên/tắt từng huy hiệu ở trang tính HuyHieu'],
  ['HH_NGAY_TET', '06/02/2027', 'Pha 14: ngày mùng 1 Tết (huy hiệu ẩn "Xông đất"), sửa mỗi năm'],
  ['CHO_XH_XP_TUAN', 'CO', 'Pha 15: CO = học sinh có bảng xếp hạng XP tuần (cần bật Thành tích và Bảng xếp hạng); KHONG = ẩn'],
  ['BIET_DANH_TU_CAM', '', 'Pha 15: từ cấm thêm trong biệt danh, cách nhau dấu phẩy (máy đã có sẵn danh sách từ tục cơ bản)'],
  ['CHO_HOI_DAP', 'CO', 'Pha 16: CO = học sinh hỏi nhóm theo từng câu, giảng cho bạn (cần bật Thành tích và Nhóm học); KHONG = ẩn (dữ liệu giữ nguyên)'],
  ['CHO_PHONG_HOC', 'CO', 'Pha 16: CO = nhóm hẹn giờ cùng làm một đề chung (phòng học chung); KHONG = ẩn'],
  ['HOI_DAP_XP', '10', 'Pha 16: XP người giảng nhận khi bạn bấm "Hiểu rồi" (mỗi câu hỏi một lần; giáo viên giảng không tính)'],
  ['HOI_DAP_XP_NGAY', '30', 'Pha 16: XP giảng tối đa mỗi ngày của một em (vẫn trong trần XP ngày chung)'],
  ['HOI_DAP_TU_CAM', '', 'Pha 16: từ cấm thêm trong hỏi đáp, cách nhau dấu phẩy (máy đã có sẵn danh sách từ tục cơ bản)'],
  ['CHO_THUONG_DIEM_CAO', 'CO', 'Pha 17: CO = thưởng Đỉnh (vinh danh lớp 7 ngày + khung vàng) và Bứt phá (+1 thẻ giữ lửa + nền tên) cho lượt đầu đề Kiểm tra từ 20 câu (cần bật Thành tích); KHONG = ẩn (dữ liệu giữ nguyên)'],
  ['DINH_DIEM', '8.5', 'Pha 17: từ điểm này (lượt đầu đề Kiểm tra) là Đỉnh'],
  ['DINH_TOP', '3', 'Pha 17: top mấy của lớp được Đỉnh (chỉ khi lớp có từ 10 bài nộp đề đó; 0 = không xét top)'],
  ['BUT_PHA_DIEM', '1', 'Pha 17: Bứt phá khi lượt đầu cao hơn điểm tốt nhất cũ (lượt đầu các đề Kiểm tra từ 20 câu) ít nhất ngần này điểm'],
  ['CHO_NUOC_RUT', 'CO', 'Pha 18: CO = chế độ nước rút trước kỳ thi (khai kỳ thi ở trang quản trị; cần bật Thành tích); KHONG = tắt'],
  ['NUOC_RUT_SO_NGAY', '30', 'Pha 18: bật nước rút khi còn ngần này ngày tới kỳ thi (kỳ có số ngày riêng thì theo kỳ)'],
  ['THI_THU_SO_PHUT', '50', 'Pha 18: thời gian đề thi thử hằng tuần (phút)'],
  ['THI_THU_CHUONG', '', 'Pha 18: chương ra đề thi thử, cách nhau dấu phẩy (VD: Vật lí nhiệt, Khí lí tưởng). Trống = mọi chương của khối trong kho luyện tập'],
  ['CHO_THU_THACH', 'CO', 'Pha 19: CO = thử thách tháng và thử thách lớp (cần bật Thành tích); KHONG = tắt, không đếm'],
  ['THU_THACH_NGAY', '21', 'Pha 19: số ngày học để đạt thử thách tháng (tháng ngắn hoặc nhiều ngày nghỉ thì tự giảm)'],
  ['THU_THACH_XP_LOP', '50', 'Pha 19: XP cho em góp đủ phần khi lớp đạt mốc thử thách (ngoài trần ngày)']
];

var MAX_FAIL = 5;            // số lần nhập sai PIN/mật khẩu trước khi bị khóa tạm
var LOCK_SECONDS = 600;      // khóa 10 phút
var GRACE_SECONDS = 120;     // cho phép nộp trễ tối đa 2 phút so với giờ làm bài
var CACHE_SECONDS = 60;      // máy chủ nhớ tạm dữ liệu trang tính 60 giây (QUYET-DINH §7)
var CACHE_CHUNK_BYTES = 90000;   // mỗi mảnh đệm ≤ 90 000 byte (CacheService giới hạn 100 KB/khóa)
var CACHE_MAX_BYTES = 900000;    // bảng lớn hơn ~900 KB thì không đệm
var GEN_SECONDS = 21600;         // khóa thế hệ tbgen_* sống tối đa 6 giờ

/* =====================================================================
 *  CÀI ĐẶT BAN ĐẦU
 * ===================================================================== */

/** Chạy hàm này MỘT LẦN sau khi dán code (nút ▶ Chạy). Chạy lại cũng không mất dữ liệu. */
function setup() {
  var ss = ss_();
  bumpAllGens_();
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    var labels = SCHEMA[name].map(function (d) { return d[1]; });
    var lastCol = Math.max(sh.getLastColumn(), 1);
    var cur = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
    if (cur.every(function (c) { return c === ''; })) {
      duCot_(sh, labels.length);
      sh.getRange(1, 1, 1, labels.length).setValues([labels]);
    } else {
      var missing = labels.filter(function (l) { return cur.indexOf(l) < 0; });
      if (missing.length) { duCot_(sh, lastCol + missing.length); sh.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]); }
    }
    var nCol = sh.getLastColumn();
    var maxRows = sh.getMaxRows();
    sh.getRange(1, 1, 1, nCol).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, maxRows, nCol).setNumberFormat('@');
    if (name === 'KetQua' || name === 'KetQuaLuyenTap') applyResultFormats_(sh, name);
  });
  var have = readTable_('CaiDat').map(function (r) { return r.khoa; });
  var add = DEFAULT_SETTINGS.filter(function (s) { return have.indexOf(s[0]) < 0; }).map(function (s) {
    return { khoa: s[0], giaTri: typeof s[1] === 'function' ? s[1]() : s[1], ghiChu: s[2] };
  });
  appendRows_('CaiDat', add);
  secret_();
  if (!readTable_('HocSinh').length) seedStudents_();
  if (!readTable_('DeThi').length) seedExam_();
  seedLoiThoai_(); // Pha 10
  seedHuyHieu_(); // Pha 14
  tdMoc_(); // Pha 17: đề Kiểm tra có bảng mở trước lúc này không xét Đỉnh
  ['Sheet1', 'Trang tính1', 'Trang tính 1'].forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });
  bumpAllGens_();
  var pw = getSetting_('MAT_KHAU_QUAN_TRI');
  Logger.log('✅ Cài đặt xong! Mật khẩu trang quản trị: ' + pw + '  (xem/đổi ở trang tính CaiDat)');
  return 'OK';
}

/**
 * Chạy tay trong trình soạn Apps Script SAU khi triển khai (chọn hàm này → ▶ Chạy → xem "Nhật ký thực thi").
 * Chỉ ĐỌC: không sửa trang tính, kho hay Drive. Việc ghi duy nhất là 1 khóa thử trong CacheService (xóa ngay sau đó).
 * Không in mật khẩu, PIN hay id file.
 */
function kiemTraSauTrienKhai() {
  var dong = [], soLoi = 0, soCanhBao = 0;
  var ok = function (m) { dong.push('✅ ' + m); };
  var canhBao = function (m) { soCanhBao++; dong.push('⚠️ ' + m); };
  var loi = function (m) { soLoi++; dong.push('❌ ' + m); };
  var msg = function (e) { return String(e && e.message || e); };
  MEMO_ = {};
  ok('Phiên bản máy chủ: ' + APP_VERSION + ' · tính năng: ' + FEATURES.join(', '));

  // 1. Trang tính và cột tiêu đề (đọc hàng tiêu đề, không thêm gì)
  var ss = ss_();
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) { loi('Thiếu trang tính "' + name + '". Hãy chạy hàm setup() một lần.'); return; }
    var lastCol = sh.getLastColumn();
    var header = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
    var thieu = SCHEMA[name].map(function (d) { return d[1]; }).filter(function (l) { return header.indexOf(l) < 0; });
    var trung = header.filter(function (h, i) { return h && header.indexOf(h) !== i; });
    var soHang = Math.max(sh.getLastRow() - 1, 0);
    if (thieu.length) loi(name + ': thiếu cột ' + thieu.map(function (l) { return '"' + l + '"'; }).join(', ') + '. Hãy chạy hàm setup() một lần.');
    else if (trung.length) canhBao(name + ': có cột trùng tên ' + trung.map(function (l) { return '"' + l + '"'; }).join(', ') + '. Xóa bớt cột trùng (giữ cột có dữ liệu).');
    else ok(name + ': đủ ' + SCHEMA[name].length + ' cột, ' + soHang + ' hàng dữ liệu.');
    // R-10 (Pha 2): CauHoi sắp hết số hàng đã định dạng văn bản
    if (name === 'CauHoi' && sh.getLastRow() > sh.getMaxRows() - 100) {
      canhBao('CauHoi đã dùng ' + sh.getLastRow() + '/' + sh.getMaxRows() + ' hàng. Thêm hàng trống ở cuối trang tính rồi chạy setup() để định dạng.');
    }
  });

  // 2. CaiDat: đủ khóa, không trùng (đọc thẳng Sheet, không qua đệm)
  var caiDat = [];
  try { caiDat = readSheet_('CaiDat'); } catch (e) { loi('Không đọc được CaiDat: ' + msg(e)); }
  MEMO_.CaiDat = caiDat; // getSetting_ dùng bản vừa đọc, không ghi đệm
  var khoa = caiDat.map(function (r) { return r.khoa; });
  var thieuKhoa = DEFAULT_SETTINGS.map(function (d) { return d[0]; }).filter(function (k) { return khoa.indexOf(k) < 0; });
  var trungKhoa = khoa.filter(function (k, i) { return k && khoa.indexOf(k) !== i; });
  if (thieuKhoa.length) loi('CaiDat thiếu dòng: ' + thieuKhoa.join(', ') + '. Hãy chạy hàm setup() một lần.');
  else ok('CaiDat: đủ ' + DEFAULT_SETTINGS.length + ' dòng cài đặt.');
  if (trungKhoa.length) canhBao('CaiDat có dòng trùng khóa: ' + trungKhoa.join(', ') + '. Xóa dòng thừa (máy chủ chỉ đọc dòng đầu tiên).');
  if (!getSetting_('MAT_KHAU_QUAN_TRI')) loi('CaiDat: MAT_KHAU_QUAN_TRI đang trống. Đặt mật khẩu quản trị trong CaiDat.');

  // 3. Kho câu hỏi (chỉ đọc hàng tiêu đề và số hàng)
  if (!idFromSetting_(getSetting_('KHO_CAU_HOI_ID'))) {
    canhBao('Chưa có KHO_CAU_HOI_ID: tab Ngân hàng chưa dùng được. Dán link file "KHO CÂU HỎI VẬT LÝ" ở Cài đặt của trang quản trị.');
  } else {
    try {
      var kho = bankOpen_();
      ok('Mở được kho câu hỏi: trang "' + BANK_SHEET + '" có ' + Math.max(kho.lastRow - 1, 0) + ' hàng, đủ cột cần đọc.');
    } catch (e) { loi('Kho câu hỏi: ' + msg(e)); }
  }
  var thuMuc = idFromSetting_(getSetting_('THU_MUC_HINH_KHO_ID'));
  if (!thuMuc) canhBao('Chưa có THU_MUC_HINH_KHO_ID: hình của kho sẽ được tìm trên toàn Drive (chậm hơn). Nên dán link thư mục "02. HÌNH VẼ".');
  else {
    try { ok('Mở được thư mục hình của kho: "' + DriveApp.getFolderById(thuMuc).getName() + '".'); }
    catch (e) { loi('Không mở được thư mục hình của kho (' + msg(e) + '). Kiểm tra THU_MUC_HINH_KHO_ID.'); }
  }
  var luyen = getSetting_('CHO_LUYEN_TAP').toUpperCase() === 'CO';
  ok('Luyện tập cho học sinh: ' + (luyen ? 'đang BẬT' : 'đang TẮT (bật ở Cài đặt khi đã đưa câu vào luyện tập)') + '.');
  ok('Soát câu (Pha 8): tab "Soát câu" trong trang quản trị; học sinh báo lỗi câu: ' + (reportOn_() ? 'đang BẬT' : 'đang TẮT') + '.');

  // 4. Bộ nhớ đệm: ghi thử 1 khóa, đọc lại, xóa
  try {
    var c = CacheService.getScriptCache();
    var k = 'kiemtra_' + Utilities.getUuid().slice(0, 8), v = String(Date.now());
    c.put(k, v, 60);
    var doc = c.get(k);
    c.remove(k);
    if (doc === v) ok('Bộ nhớ đệm (CacheService): ghi/đọc thử được.');
    else canhBao('Bộ nhớ đệm không đọc lại được khóa thử. Web vẫn chạy đúng nhưng chậm hơn.');
  } catch (e) { canhBao('Bộ nhớ đệm lỗi (' + msg(e) + '). Web vẫn chạy đúng nhưng chậm hơn.'); }

  var ketLuan = soLoi ? '❌ CÓ ' + soLoi + ' LỖI cần sửa' : soCanhBao ? '✅ CHẠY ĐƯỢC, có ' + soCanhBao + ' lưu ý' : '✅ TẤT CẢ ĐỀU ỔN';
  dong.push(ketLuan + '. Mở trang quản trị → Cài đặt: phải thấy "Phiên bản máy chủ ' + APP_VERSION + '".');
  Logger.log('KIỂM TRA SAU TRIỂN KHAI\n' + dong.join('\n'));
  return { loi: soLoi, canhBao: soCanhBao, dong: dong };
}

function applyResultFormats_(sh, name) {
  var nCol = sh.getLastColumn(), maxRows = sh.getMaxRows();
  if (!nCol) return;
  var header = sh.getRange(1, 1, 1, nCol).getValues()[0].map(String);
  RESULT_NUMBER_FORMATS.forEach(function (p) {
    var c = header.indexOf(labelOf_(name, p[0])) + 1;
    if (c > 0 && maxRows > 1) sh.getRange(2, c, maxRows - 1, 1).setNumberFormat(p[1]);
  });
}

function seedStudents_() {
  appendRows_('HocSinh', [{
    id: 'HS0001', hoTen: 'Học Sinh Mẫu', lop: '12A1', ngaySinh: '01/01/2008', pin: '', email: '',
    trangThai: 'HOAT_DONG', ngayTao: nowIso_()
  }]);
}

function seedExam_() {
  var id = 'DEMAU';
  appendRows_('DeThi', [{
    id: id, tieuDe: 'Đề mẫu — Vật lý 12 (6 câu)', lop: '', moTa: 'Đề mẫu để thử hệ thống. Có đủ 3 phần như đề thi tốt nghiệp THPT.',
    thoiGian: 15, trangThai: 'MO', batDau: '', ketThuc: '', soLanLam: 0, hienLoiGiai: 'NGAY', tronCau: 'KHONG',
    ngayTao: nowIso_(), capNhat: nowIso_()
  }]);
  var q = [
    { loai: 'TN', chuDe: 'Vật lí nhiệt', mucDo: 'NB', noiDung: 'Ở áp suất tiêu chuẩn, nhiệt độ sôi của nước theo thang Kelvin xấp xỉ bằng',
      A: '100 K', B: '273 K', C: '373 K', D: '212 K', dapAn: 'C', loiGiai: '$T = t + 273 = 100 + 273 = 373$ K.' },
    { loai: 'TN', chuDe: 'Khí lí tưởng', mucDo: 'TH', noiDung: 'Một lượng khí lí tưởng được nén đẳng nhiệt từ 6 lít xuống 2 lít. Áp suất của khối khí',
      A: 'giảm 3 lần.', B: 'tăng 3 lần.', C: 'tăng 9 lần.', D: 'không đổi.', dapAn: 'B', loiGiai: 'Đẳng nhiệt: $pV$ = hằng số, $V$ giảm 3 lần nên $p$ tăng 3 lần.' },
    { loai: 'TN', chuDe: 'Từ trường', mucDo: 'NB', noiDung: 'Đơn vị của cảm ứng từ là',
      A: 'tesla (T).', B: 'vêbe (Wb).', C: 'henry (H).', D: 'vôn (V).', dapAn: 'A', loiGiai: 'Cảm ứng từ $B$ có đơn vị tesla (T).' },
    { loai: 'DS', chuDe: 'Khí lí tưởng', mucDo: 'TH', noiDung: 'Một bình kín chứa khí lí tưởng ở 27 °C, áp suất $2.10^5$ Pa. Đun nóng khí (thể tích không đổi) đến 127 °C.',
      A: 'Nhiệt độ tuyệt đối ban đầu của khí là 300 K.', B: 'Áp suất của khí tỉ lệ thuận với nhiệt độ Celsius.',
      C: 'Áp suất của khí sau khi đun xấp xỉ $2,67.10^5$ Pa.', D: 'Khối lượng riêng của khí tăng khi đun nóng.',
      dapAn: 'DSDS', loiGiai: 'a) $T_1 = 300$ K — Đúng. b) Áp suất tỉ lệ với nhiệt độ tuyệt đối, không phải nhiệt độ Celsius — Sai. c) $p_2 = p_1\\frac{T_2}{T_1} = 2.10^5\\cdot\\frac{400}{300} \\approx 2,67.10^5$ Pa — Đúng. d) Khối lượng và thể tích không đổi nên khối lượng riêng không đổi — Sai.' },
    { loai: 'TL', chuDe: 'Vật lí nhiệt', mucDo: 'VD', noiDung: 'Cần cung cấp bao nhiêu kJ nhiệt lượng để làm nóng 2 kg nước từ 20 °C lên 70 °C? Biết nhiệt dung riêng của nước là 4200 J/(kg.K).',
      dapAn: '420', loiGiai: '$Q = mc\\Delta t = 2\\cdot 4200\\cdot 50 = 420\\,000$ J $= 420$ kJ.' },
    { loai: 'TL', chuDe: 'Vật lí hạt nhân', mucDo: 'VD', noiDung: 'Một chất phóng xạ có chu kì bán rã 8 ngày. Sau 24 ngày, số hạt nhân còn lại bằng bao nhiêu phần trăm số hạt nhân ban đầu? (làm tròn đến hàng phần mười)',
      dapAn: '12,5', loiGiai: '$\\frac{N}{N_0} = 2^{-t/T} = 2^{-3} = 0,125 = 12,5\\%$.' }
  ];
  appendRows_('CauHoi', q.map(function (x, i) {
    return normalizeQuestion_(Object.assign({ examId: id, stt: i + 1 }, x), i);
  }));
}

/* =====================================================================
 *  CỔNG API
 * ===================================================================== */

function doGet() {
  return json_({ ok: true, data: { app: 'web-luyen-de', version: APP_VERSION, message: 'Máy chủ đang hoạt động' } });
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var fn = ROUTES[req.action];
    if (!fn) throw new Error('Không có chức năng: ' + req.action);
    out = { ok: true, data: fn(req) };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

var ROUTES = {
  // Công khai
  publicConfig: apiPublicConfig_,
  listClasses: apiListClasses_,
  listStudentsInClass: apiListStudentsInClass_,
  loginPin: apiLoginPin_,
  loginGoogle: apiLoginGoogle_,
  linkGoogle: apiLinkGoogle_,
  loginAdminPassword: apiLoginAdminPassword_,
  // Học sinh
  me: apiMe_,
  bootstrap: apiBootstrap_,
  listExams: apiListExams_,
  startExam: apiStartExam_,
  submitExam: apiSubmitExam_,
  myResults: apiMyResults_,
  getResult: apiGetResult_,
  changePin: apiChangePin_,
  myStats: apiMyStats_,
  leaderboard: apiLeaderboard_,
  // Giáo viên
  adminBootstrap: apiAdminBootstrap_,
  adminOverview: apiAdminOverview_,
  adminListStudents: apiAdminListStudents_,
  adminSaveStudent: apiAdminSaveStudent_,
  adminImportStudents: apiAdminImportStudents_,
  adminDeleteStudent: apiAdminDeleteStudent_,
  adminListExams: apiAdminListExams_,
  adminGetExam: apiAdminGetExam_,
  adminSaveExam: apiAdminSaveExam_,
  adminDeleteExam: apiAdminDeleteExam_,
  adminResults: apiAdminResults_,
  adminDeleteResult: apiAdminDeleteResult_,
  adminExamStats: apiAdminExamStats_,
  adminGradebook: apiAdminGradebook_,
  adminUploadImage: apiAdminUploadImage_,
  adminGetSettings: apiAdminGetSettings_,
  adminSaveSettings: apiAdminSaveSettings_,
  // Ngân hàng câu hỏi (Pha 2)
  adminBankMeta: apiAdminBankMeta_,
  adminBankList: apiAdminBankList_,
  adminBankSource: apiAdminBankSource_,
  adminBankMatrix: apiAdminBankMatrix_,
  adminBankToQuestions: apiAdminBankToQuestions_,
  // Luyện tập (Pha 4)
  practiceMeta: apiPracticeMeta_,
  practiceStart: apiPracticeStart_,
  adminPracticeSync: apiAdminPracticeSync_,
  adminPracticeList: apiAdminPracticeList_,
  adminPracticeToggle: apiAdminPracticeToggle_,
  adminPracticePlan: apiAdminPracticePlan_, // Pha 21: chỉ đọc
  // Sổ tay cá nhân (Pha 7)
  notebook: apiNotebook_,
  notebookItem: apiNotebookItem_,
  notebookTag: apiNotebookTag_,
  notebookNote: apiNotebookNote_,
  notebookResult: apiNotebookResult_,
  // Soát câu (Pha 8)
  adminReviewList: apiAdminReviewList_,
  adminReviewMark: apiAdminReviewMark_,
  reportQuestion: apiReportQuestion_,
  // Thành tích (Pha 10)
  xpMe: apiXpMe_,
  xpChon: apiXpChon_,
  adminXpLop: apiAdminXpLop_,
  nvDoi: apiNvDoi_, // Pha 11
  // Chuỗi ngày + Cần nhắc (Pha 12)
  nhacDaXem: apiNhacDaXem_,
  adminCanNhac: apiAdminCanNhac_,
  adminNhac: apiAdminNhac_,
  adminHocSinhChuoi: apiAdminHocSinhChuoi_,
  // Nhóm học (Pha 13)
  nhomCuaEm: apiNhomCuaEm_,
  nhomTao: apiNhomTao_,
  nhomVao: apiNhomVao_,
  nhomRoi: apiNhomRoi_,
  nhomDoiMa: apiNhomDoiMa_,
  nhomMucTieu: apiNhomMucTieu_,
  nhomCoVu: apiNhomCoVu_,
  coVuDaXem: apiCoVuDaXem_,
  adminNhomList: apiAdminNhomList_,
  adminNhomLuu: apiAdminNhomLuu_,
  adminNhomXoa: apiAdminNhomXoa_,
  adminNhomXep: apiAdminNhomXep_,
  adminNhomDoiMa: apiAdminNhomDoiMa_,
  // Huy hiệu (Pha 14)
  huyHieuCuaEm: apiHuyHieuCuaEm_,
  huyHieuTrung: apiHuyHieuTrung_,
  adminHuyHieuLop: apiAdminHuyHieuLop_,
  adminHuyHieuEm: apiAdminHuyHieuEm_,
  // Loại đề, biệt danh, xếp hạng XP tuần (Pha 15)
  bietDanhCuaEm: apiBietDanhCuaEm_,
  bietDanhLuu: apiBietDanhLuu_,
  xepHangXpTuan: apiXepHangXpTuan_,
  adminBietDanhSua: apiAdminBietDanhSua_,
  // Học cùng nhau: hỏi đáp theo câu, câu cả nhóm hay sai, phòng học chung (Pha 16)
  hoiDapNhom: apiHoiDapNhom_,
  hoiDapSoan: apiHoiDapSoan_,
  hoiDapXem: apiHoiDapXem_,
  hoiDapHoi: apiHoiDapHoi_,
  hoiDapGiang: apiHoiDapGiang_,
  hoiDapHieu: apiHoiDapHieu_,
  nenTenChon: apiNenTenChon_, // Pha 17
  vinhDanhAn: apiVinhDanhAn_,
  adminThuongDe: apiAdminThuongDe_,
  adminThuongBo: apiAdminThuongBo_,
  hoiDapChuaHieu: apiHoiDapChuaHieu_,
  hoiDapTheoDoi: apiHoiDapTheoDoi_,
  hoiDapDong: apiHoiDapDong_,
  hoiDapBaoCao: apiHoiDapBaoCao_,
  hoiDapAnh: apiHoiDapAnh_,
  hoiDapDaXem: apiHoiDapDaXem_,
  phongHen: apiPhongHen_,
  phongNhanLoi: apiPhongNhanLoi_,
  phongHuy: apiPhongHuy_,
  phongBatDau: apiPhongBatDau_,
  phongSoSanh: apiPhongSoSanh_,
  adminHoiDapList: apiAdminHoiDapList_,
  adminHoiDapXem: apiAdminHoiDapXem_,
  adminHoiDapGiang: apiAdminHoiDapGiang_,
  adminHoiDapAn: apiAdminHoiDapAn_,
  // Nước rút trước kỳ thi (Pha 18)
  nuocRut: apiNuocRut_,
  nuocRutDoiBai: apiNuocRutDoiBai_,
  thiThuStart: apiThiThuStart_,
  adminKyThi: apiAdminKyThi_,
  adminNuocRut: apiAdminNuocRut_,
  adminThiThuXem: apiAdminThiThuXem_,
  adminThiThuBoCau: apiAdminThiThuBoCau_,
  // Thử thách tháng và thử thách lớp (Pha 19)
  thuThach: apiThuThach_,
  thuThachXem: apiThuThachXem_,
  // Cuốn lịch (Pha 23)
  cuonLich: apiCuonLich_,
  cuonLichLuu: apiCuonLichLuu_,
  adminThuThach: apiAdminThuThach_,
  adminThuThachLuu: apiAdminThuThachLuu_,
  adminThuThachKet: apiAdminThuThachKet_
};

/* =====================================================================
 *  API CÔNG KHAI & ĐĂNG NHẬP
 * ===================================================================== */

function apiPublicConfig_() {
  return {
    appName: getSetting_('TEN_UNG_DUNG') || 'Luyện đề Vật lý',
    googleClientId: getSetting_('GOOGLE_CLIENT_ID') || '',
    showLeaderboard: yes_(getSetting_('HIEN_BANG_XEP_HANG')),
    version: APP_VERSION,
    features: FEATURES.slice(),
    practice: practiceOn_(),
    notebook: notebookOn_(),
    baoLoi: reportOn_(),
    thanhTich: thanhTichOn_(),
    nhiemVu: nvOn_(),
    nhom: nhomOn_(), // Pha 13
    huyHieu: hhOn_(), // Pha 14
    xhXpTuan: xhXpOn_(), // Pha 15
    hoiDap: hdOn_(), // Pha 16
    phongHoc: phOn_(),
    thuThach: tcOn_() // Pha 19
  };
}

function apiListClasses_() {
  var set = {};
  activeStudents_().forEach(function (s) { if (s.lop) set[s.lop] = 1; });
  return Object.keys(set).sort(sortVi_);
}

function apiListStudentsInClass_(req) {
  var lop = str_(req.lop);
  return activeStudents_().filter(function (s) { return s.lop === lop; })
    .map(function (s) { return { id: s.id, hoTen: s.hoTen }; })
    .sort(function (a, b) { return sortVi_(firstNameKey_(a.hoTen), firstNameKey_(b.hoTen)); });
}

function apiLoginPin_(req) {
  var st = checkPin_(req.studentId, req.pin);
  return { token: makeSession_({ role: 'student', sid: st.id }), user: publicStudent_(st) };
}

function apiLoginGoogle_(req) {
  var g = verifyGoogle_(req.credential);
  if (req.as === 'teacher') {
    if (!isTeacherEmail_(g.email)) throw new Error('Email ' + g.email + ' không có quyền quản trị. Thêm email này vào CaiDat → EMAIL_GIAO_VIEN.');
    return { token: makeSession_({ role: 'teacher', email: g.email }), user: { role: 'teacher', email: g.email, name: g.name } };
  }
  var st = activeStudents_().filter(function (s) { return low_(s.email) === g.email; })[0];
  if (st) return { token: makeSession_({ role: 'student', sid: st.id }), user: publicStudent_(st) };
  return { needLink: yes_(getSetting_('CHO_LIEN_KET_GOOGLE')), email: g.email };
}

function apiLinkGoogle_(req) {
  if (!yes_(getSetting_('CHO_LIEN_KET_GOOGLE'))) throw new Error('Giáo viên chưa cho phép tự liên kết Google. Hãy đăng nhập bằng PIN.');
  var g = verifyGoogle_(req.credential);
  var st = checkPin_(req.studentId, req.pin);
  withLock_(function () {
    var all = readTable_('HocSinh', { fresh: true });
    var other = all.filter(function (s) { return low_(s.email) === g.email && s.id !== st.id; })[0];
    if (other) throw new Error('Email này đã được liên kết với học sinh khác. Hãy báo giáo viên.');
    var cur = all.filter(function (s) { return s.id === st.id; })[0];
    if (!cur) throw new Error('Không tìm thấy học sinh hoặc tài khoản đã bị khóa.');
    updateRow_('HocSinh', cur._row, { email: g.email }, 'id', st.id);
  });
  return { token: makeSession_({ role: 'student', sid: st.id }), user: publicStudent_(Object.assign(st, { email: g.email })) };
}

function apiLoginAdminPassword_(req) {
  var key = 'fail_admin';
  guardFails_(key);
  var pw = String(getSetting_('MAT_KHAU_QUAN_TRI') || '');
  if (!pw || String(req.password || '') !== pw) {
    addFail_(key);
    throw new Error('Mật khẩu không đúng.');
  }
  clearFails_(key);
  return { token: makeSession_({ role: 'teacher', email: 'password' }), user: { role: 'teacher', name: 'Giáo viên' } };
}

function checkPin_(studentId, pin) {
  var st = findStudent_(str_(studentId));
  if (!st || st.trangThai === 'KHOA') throw new Error('Không tìm thấy học sinh hoặc tài khoản đã bị khóa.');
  var key = 'fail_' + st.id;
  guardFails_(key);
  if (String(pin || '').trim() !== pinOf_(st)) {
    var left = addFail_(key);
    throw new Error('Mã PIN không đúng.' + (left > 0 ? ' Còn ' + left + ' lần thử.' : ''));
  }
  clearFails_(key);
  return st;
}

function pinOf_(st) {
  var p = String(st.pin || '').replace(/\D/g, '');
  if (p) return p;
  var m = String(st.ngaySinh || '').match(/(\d{1,2})\D+(\d{1,2})/);
  if (!m) return '__khong_co_pin__';
  return pad2_(m[1]) + pad2_(m[2]);
}

function guardFails_(key) {
  var n = Number(CacheService.getScriptCache().get(key) || 0);
  if (n >= MAX_FAIL) throw new Error('Nhập sai quá ' + MAX_FAIL + ' lần. Vui lòng thử lại sau 10 phút.');
}
function addFail_(key) {
  var c = CacheService.getScriptCache();
  var n = Number(c.get(key) || 0) + 1;
  c.put(key, String(n), LOCK_SECONDS);
  return MAX_FAIL - n;
}
function clearFails_(key) { CacheService.getScriptCache().remove(key); }

function verifyGoogle_(credential) {
  var clientId = getSetting_('GOOGLE_CLIENT_ID');
  if (!clientId) throw new Error('Chưa cài đặt đăng nhập Google (thiếu GOOGLE_CLIENT_ID).');
  if (!credential) throw new Error('Thiếu thông tin đăng nhập Google.');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Đăng nhập Google không hợp lệ hoặc đã hết hạn.');
  var info = JSON.parse(res.getContentText());
  if (info.aud !== clientId) throw new Error('Đăng nhập Google không hợp lệ (sai Client ID).');
  if (String(info.email_verified) !== 'true') throw new Error('Email Google chưa được xác minh.');
  return { email: low_(info.email), name: info.name || info.email };
}

function isTeacherEmail_(email) {
  return String(getSetting_('EMAIL_GIAO_VIEN') || '').split(/[,;\s]+/).map(low_).filter(String).indexOf(low_(email)) >= 0;
}

/* =====================================================================
 *  PHIÊN ĐĂNG NHẬP (token ký HMAC, không cần lưu trữ)
 * ===================================================================== */

function secret_() {
  if (MEMO_.__secret) return MEMO_.__secret; // một lần đọc Properties mỗi request
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  MEMO_.__secret = s;
  return s;
}

function signToken_(payload) {
  var body = Utilities.base64EncodeWebSafe(Utilities.newBlob(JSON.stringify(payload)).getBytes());
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_()));
  return body + '.' + sig;
}

function readToken_(tok, type) {
  if (!tok || typeof tok !== 'string') return null;
  var parts = tok.split('.');
  if (parts.length !== 2) return null;
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret_()));
  if (sig !== parts[1]) return null;
  var p;
  try { p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()); } catch (e) { return null; }
  if (p.t !== type) return null;
  if (p.exp && Date.now() > p.exp) return null;
  return p;
}

function makeSession_(o) {
  var days = o.role === 'teacher' ? 1 : 30;
  return signToken_(Object.assign({ t: 's', exp: Date.now() + days * 86400000 }, o));
}

function requireUser_(req) {
  var p = readToken_(req.token, 's');
  if (!p) throw new Error('AUTH: Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  if (p.role === 'teacher') return { role: 'teacher', email: p.email };
  var st = findStudent_(p.sid);
  if (!st || st.trangThai === 'KHOA') throw new Error('AUTH: Tài khoản không còn hoạt động.');
  return { role: 'student', student: st };
}

function requireStudent_(req) {
  var u = requireUser_(req);
  if (u.role !== 'student') throw new Error('Chức năng này dành cho học sinh.');
  return u.student;
}

function requireTeacher_(req) {
  var u = requireUser_(req);
  if (u.role !== 'teacher') throw new Error('AUTH: Bạn không có quyền giáo viên.');
  return u;
}

/* =====================================================================
 *  HỌC SINH: ĐỀ THI, LÀM BÀI, KẾT QUẢ
 * ===================================================================== */

function apiMe_(req) {
  var u = requireUser_(req);
  return u.role === 'teacher' ? { role: 'teacher', email: u.email } : publicStudent_(u.student);
}

/** Gộp các lần gọi khi học sinh mở trang: thông tin của em, cấu hình, danh sách đề, kết quả (không có đáp án). */
function apiBootstrap_(req) {
  var st = requireStudent_(req);
  return { me: publicStudent_(st), pub: apiPublicConfig_(), exams: apiListExams_(req), results: apiMyResults_(req), v: APP_VERSION, xp: xpSummarySafe_(st) };
}

function apiListExams_(req) {
  var st = requireStudent_(req);
  var allRs = readTable_('KetQua');
  var mine = allRs.filter(function (r) { return r.studentId === st.id; });
  var counts = countQuestions_();
  var taken = takenCounts_(allRs); // Pha 9: số học sinh khác nhau đã nộp mỗi đề
  return readTable_('DeThi').filter(function (e) { return examVisibleTo_(e, st); }).map(function (e) {
    var rs = mine.filter(function (r) { return r.examId === e.id; });
    var best = rs.reduce(function (m, r) { return Math.max(m, num_(r.diem)); }, -1);
    var info = examStatus_(e);
    var max = num_(e.soLanLam);
    return {
      id: e.id, tieuDe: e.tieuDe, moTa: e.moTa, thoiGian: num_(e.thoiGian), soCau: counts[e.id] || 0,
      batDau: e.batDau, ketThuc: e.ketThuc, soLanLam: max, daLam: rs.length,
      diemCaoNhat: best >= 0 ? best : null, open: info.open, trangThaiText: info.text,
      canStart: info.open && (!max || rs.length < max) && (counts[e.id] || 0) > 0,
      lastResultId: rs.length ? rs[rs.length - 1].id : null,
      diemGanNhat: rs.length ? num_(rs[rs.length - 1].diem) : null,
      mucTieuGanNhat: rs.length && rs[rs.length - 1].mucTieu !== '' ? num_(rs[rs.length - 1].mucTieu) : null,
      soNguoiLam: taken[e.id] || 0,
      loaiDe: loaiDe_(e) // Pha 15
    };
  }).sort(function (a, b) { return (b.open - a.open) || String(b.batDau || '').localeCompare(String(a.batDau || '')); });
}

function apiStartExam_(req) {
  var st = requireStudent_(req);
  var e = findExam_(req.examId);
  if (!e || !examVisibleTo_(e, st)) throw new Error('Không tìm thấy đề.');
  var info = examStatus_(e);
  if (!info.open) throw new Error('Đề ' + info.text.toLowerCase() + '.');
  var max = num_(e.soLanLam);
  if (max) {
    var done = readTable_('KetQua').filter(function (r) { return r.studentId === st.id && r.examId === e.id; }).length;
    if (done >= max) throw new Error('Em đã dùng hết ' + max + ' lượt làm đề này.');
  }
  var qs = examQuestions_(e.id);
  if (!qs.length) throw new Error('Đề chưa có câu hỏi.');
  if (yes_(e.tronCau)) qs = shuffleWithinParts_(qs);
  var pm = yes_(e.tronPA) ? optionPerms_(qs) : null; // Pha 9: trộn phương án A–D câu Phần I
  var dur = Math.max(1, num_(e.thoiGian) || 45) * 60;
  var now = Date.now();
  // Nếu đề có giờ đóng, không cho làm quá giờ đóng
  var end = parseDate_(e.ketThuc);
  if (end) dur = Math.min(dur, Math.max(60, Math.floor((end.getTime() - now) / 1000)));
  var goal = parseGoal_(req.mucTieu);
  var attempt = { t: 'a', aid: Utilities.getUuid(), sid: st.id, eid: e.id, st: now, dur: dur, exp: now + (dur + 6 * 3600) * 1000, goal: goal };
  if (pm && Object.keys(pm).length) attempt.pm = pm;
  return {
    attemptToken: signToken_(attempt), startedAt: now, durationSec: dur, serverNow: now, mucTieu: goal,
    exam: { id: e.id, tieuDe: e.tieuDe, moTa: e.moTa },
    questions: qs.map(function (q) {
      var o = { stt: q.stt, phan: q.phan, loai: q.loai, noiDung: q.noiDung, hinhAnh: q.hinhAnh, A: q.A, B: q.B, C: q.C, D: q.D, diem: q.diem };
      var p = pm && pm[q.stt];
      if (p) { o.A = q[p.charAt(0)]; o.B = q[p.charAt(1)]; o.C = q[p.charAt(2)]; o.D = q[p.charAt(3)]; }
      return o;
    })
  };
}

/** Pha 9: hoán vị A–D cho từng câu TN đủ 4 phương án. { stt: 'CABD' } = ô hiển thị A chứa phương án gốc C. */
function optionPerms_(qs) {
  var pm = {};
  qs.forEach(function (q) {
    if (q.loai !== 'TN') return;
    if (!['A', 'B', 'C', 'D'].every(function (k) { return str_(q[k]) !== ''; })) return;
    var p = shuffle_(['A', 'B', 'C', 'D']).join('');
    if (p !== 'ABCD') pm[q.stt] = p;
  });
  return pm;
}

/** Pha 9: đổi câu trả lời chữ hiển thị → chữ gốc theo pm của token (token cũ không có pm thì giữ nguyên). */
function unpermAnswers_(answers, pm) {
  if (!pm) return answers;
  var out = {};
  Object.keys(answers).forEach(function (k) {
    var v = answers[k], p = pm[k];
    var i = typeof v === 'string' ? 'ABCD'.indexOf(v.trim().toUpperCase()) : -1;
    out[k] = p && v !== '' && i >= 0 && v.trim().length === 1 ? p.charAt(i) : v;
  });
  return out;
}

/** Pha 9: số lần rời trang { n, s } học sinh gửi lên → hai số nguyên đã kẹp; thiếu → ô trống. */
function leaveInfo_(v, usedSec) {
  if (v == null || typeof v !== 'object') return { n: '', s: '' };
  var n = Math.floor(Number(v.n)), s = Math.floor(Number(v.s));
  n = isFinite(n) && n > 0 ? Math.min(n, 9999) : 0;
  s = isFinite(s) && s > 0 ? Math.min(s, Math.max(0, usedSec)) : 0;
  if (!n) s = 0;
  return { n: n, s: s };
}

/** Pha 9: { examId: số mã HS khác nhau đã nộp } */
function takenCounts_(rs) {
  var seen = {}, out = {};
  rs.forEach(function (r) {
    var k = r.examId + '\u0001' + r.studentId;
    if (!r.examId || !r.studentId || seen[k]) return;
    seen[k] = 1; out[r.examId] = (out[r.examId] || 0) + 1;
  });
  return out;
}

function apiSubmitExam_(req) {
  var st = requireStudent_(req);
  var a = readToken_(req.attemptToken, 'a');
  if (!a) {
    var pt = readToken_(req.attemptToken, 'p'); // lượt luyện tập (Pha 4): loại token riêng, ký như token 'a'
    if (pt) return practiceSubmit_(st, pt, req);
  }
  if (!a || a.sid !== st.id) throw new Error('Lượt làm bài không hợp lệ hoặc đã quá hạn.');
  var e = findExam_(a.eid);
  if (!e) throw new Error('Đề không còn tồn tại.');
  var cache = CacheService.getScriptCache();
  var doneKey = 'att_' + a.aid;
  var already = cache.get(doneKey);
  if (already) return apiGetResult_({ token: req.token, resultId: already });

  var qs = examQuestions_(e.id);
  var qByStt = {};
  qs.forEach(function (q) { qByStt[q.stt] = q; });
  var answers = unpermAnswers_(req.answers && typeof req.answers === 'object' ? req.answers : {}, a.pm);
  var graded = gradeExam_(qs, answers);
  var now = Date.now();
  var usedSec = Math.max(0, Math.round((now - a.st) / 1000));
  var leave = leaveInfo_(req.roiTrang, usedSec);
  var late = usedSec > a.dur + GRACE_SECONDS;
  var prev = readTable_('KetQua').filter(function (r) { return r.studentId === st.id; });
  var prevSame = prev.filter(function (r) { return r.examId === e.id; }).map(function (r) { return num_(r.diem); });
  var prevAll = prev.map(function (r) { return num_(r.diem); });
  var goal = a.goal == null ? null : num_(a.goal);
  var fb = buildFeedback_(qs, graded, { usedSec: usedSec, limitSec: a.dur, prevSame: prevSame, prevAll: prevAll, goal: goal });
  var diem10 = graded.max ? round2_(graded.score / graded.max * 10) : 0;
  var result = {
    id: newResultId_(now),
    nopLuc: fmtDateTime_(new Date(now)), hoTen: st.hoTen, lop: st.lop, tieuDe: e.tieuDe,
    diem: diem10, mucTieu: goal == null ? '' : goal, diemGoc: graded.score, diemToiDa: graded.max, soCauDung: graded.correctCount, tongCau: qs.length,
    thoiGianLam: fmtDuration_(usedSec), nhanXet: fb.text, studentId: st.id, examId: e.id,
    batDauLuc: fmtDateTime_(new Date(a.st)), thoiGianGiay: usedSec,
    ghiChu: late ? 'Nộp muộn ' + fmtDuration_(usedSec - a.dur) : '',
    roiTrang: leave.n, roiTrangGiay: leave.s,
    chiTiet: JSON.stringify(graded.items.map(function (g) {
      // Pha 4: k = mã câu kho, h = mã băm nội dung lúc làm (để "Luyện câu đã sai" nhận ra câu đã bị sửa/đánh số lại)
      var q = qByStt[g.stt] || {};
      var it = { s: g.stt, l: g.loai, a: g.answer, sc: g.score, m: g.max, c: g.correct ? 1 : 0, n: g.nCorrect, cd: g.chuDe, md: g.mucDo, p: g.phan, h: contentHash_(q) };
      if (q.maKho) it.k = q.maKho;
      var tt = answerTime_(req.times, g.stt, usedSec); // Pha 7: giây từ lúc bắt đầu tới lần sửa đáp án cuối
      if (tt != null) it.t = tt;
      return it;
    }))
  };
  nvEnsureSafe_(st, now); // soát Pha 11 N-1: chọn nhiệm vụ hôm nay TRƯỚC khi ghi bài (đề này vẫn là "đề chưa làm")
  withLock_(function () {
    // N-1 (Pha 6): mã bài phải duy nhất — kiểm trong khóa, trùng thì sinh mã khác
    for (var tries = 0; tries < 5 && resultIdTaken_('KetQua', result.id); tries++) result.id = newResultId_(now);
    appendRows_('KetQua', [result]);
  });
  nbVer_(st.id, true); // Pha 7: sổ tay của em có bài mới
  cache.put(doneKey, result.id, 21600);
  notifyTeacher_(result);
  var xp = xpView_(xpForExam_(st, e, a, graded, result, prev, now, qs)); // Pha 10: lỗi bên trong trả null, không ảnh hưởng bài nộp
  var view = buildResultView_(readTable_('KetQua').filter(function (r) { return r.id === result.id; })[0] || result, e, 'student');
  if (xp) view.xp = xp;
  return view;
}

function apiMyResults_(req) {
  var st = requireStudent_(req);
  if (req.loai === 'luyen') {
    return rowsWhere_('KetQuaLuyenTap', 'studentId', st.id)
      .map(function (r) { return nrGiauDiem_(Object.assign(resultSummary_(r), { kieu: r.kieu, luyenTap: true }), nrGiuLoiGiai_(r)); }).reverse();
  }
  return readTable_('KetQua').filter(function (r) { return r.studentId === st.id; }).map(resultSummary_).reverse();
}

function apiGetResult_(req) {
  var u = requireUser_(req);
  if (/^LT/.test(str_(req.resultId))) {
    // N-1 (Pha 6): học sinh thì ưu tiên hàng của chính mình khi (hiếm) có hai hàng cùng mã bài
    var lts = rowsWhere_('KetQuaLuyenTap', 'id', req.resultId);
    var lt = (u.role === 'student' ? lts.filter(function (x) { return x.studentId === u.student.id; })[0] : null) || lts[0];
    if (!lt) throw new Error('Không tìm thấy bài làm.');
    if (u.role === 'student' && lt.studentId !== u.student.id) throw new Error('Em không xem được bài làm này.');
    var lv = buildPracticeView_(lt, u.role);
    return u.role === 'student' ? nrGanKetQua_(lv, lt) : lv;
  }
  var rs = readTable_('KetQua').filter(function (x) { return x.id === str_(req.resultId); });
  var r = (u.role === 'student' ? rs.filter(function (x) { return x.studentId === u.student.id; })[0] : null) || rs[0];
  if (!r) throw new Error('Không tìm thấy bài làm.');
  if (u.role === 'student' && r.studentId !== u.student.id) throw new Error('Em không xem được bài làm này.');
  return buildResultView_(r, findExam_(r.examId), u.role);
}

/** Mục tiêu điểm hợp lệ: 0–10, làm tròn tới 0,25; bỏ trống → null */
function parseGoal_(v) {
  if (v == null || String(v).trim() === '') return null;
  var n = parseNum_(v);
  if (isNaN(n) || n <= 0 || n > 10) throw new Error('Mục tiêu điểm phải là số từ 0 đến 10.');
  return Math.round(n * 4) / 4;
}

/** Học sinh tự đổi PIN: cần PIN hiện tại */
function apiChangePin_(req) {
  var me = requireStudent_(req);
  withLock_(function () {
    readTable_('HocSinh', { fresh: true }); // đọc thẳng trang tính trong khóa; checkPin_ dùng lại bản này
    var st = checkPin_(me.id, req.oldPin);
    var np = String(req.newPin || '').trim();
    if (!/^\d{4}$/.test(np)) throw new Error('PIN mới phải gồm đúng 4 chữ số.');
    if (np === pinOf_(st)) throw new Error('PIN mới phải khác PIN hiện tại.');
    if (/^(\d)\1{3}$/.test(np) || np === '1234') throw new Error('PIN quá dễ đoán, hãy chọn PIN khác.');
    updateRow_('HocSinh', st._row, { pin: np }, 'id', st.id);
  });
  return true;
}

/**
 * Gợi ý đề luyện tập tương tự: ưu tiên đề có nhiều câu thuộc các chủ đề học sinh vừa mất điểm.
 */
function suggestExams_(st, r, details) {
  var lost = {};
  details.forEach(function (d) {
    var miss = num_(d.m) - num_(d.sc);
    if (miss > 1e-9 && d.cd) lost[d.cd] = (lost[d.cd] || 0) + miss;
  });
  var mine = readTable_('KetQua').filter(function (x) { return x.studentId === st.id; });
  var qByExam = {};
  readTable_('CauHoi').forEach(function (q) { (qByExam[q.examId] = qByExam[q.examId] || []).push(q); });
  var out = readTable_('DeThi').filter(function (e) {
    if (e.id === r.examId || !examVisibleTo_(e, st) || !examStatus_(e).open || !(qByExam[e.id] || []).length) return false;
    var max = num_(e.soLanLam);
    return !max || mine.filter(function (x) { return x.examId === e.id; }).length < max;
  }).map(function (e) {
    var topics = {};
    var score = 0;
    qByExam[e.id].forEach(function (q) {
      var t = str_(q.chuDe);
      if (lost[t]) { topics[t] = (topics[t] || 0) + 1; score += lost[t]; }
    });
    var done = mine.filter(function (x) { return x.examId === e.id; });
    var best = done.reduce(function (m, x) { return Math.max(m, num_(x.diem)); }, -1);
    var names = Object.keys(topics).sort(function (a, b) { return topics[b] - topics[a]; });
    return {
      id: e.id, tieuDe: e.tieuDe, thoiGian: num_(e.thoiGian), soCau: qByExam[e.id].length, score: score, daLam: done.length,
      diemCaoNhat: best >= 0 ? best : null,
      lyDo: names.length ? 'Có ' + names.map(function (t) { return topics[t] + ' câu ' + t; }).join(', ') : (done.length ? 'Luyện thêm' : 'Đề em chưa làm')
    };
  });
  var similar = out.filter(function (x) { return x.score > 0; });
  var pool = similar.length ? similar : out.filter(function (x) { return !x.daLam; });
  return pool.sort(function (a, b) { return (b.score - a.score) || (a.daLam - b.daLam); }).slice(0, 3)
    .map(function (x) { delete x.score; return x; });
}

function buildResultView_(r, e, role) {
  var details = parseJson_(r.chiTiet, []);
  var goal = null;
  if (r.mucTieu !== '' && r.mucTieu != null) {
    var g = num_(r.mucTieu), d = num_(r.diem);
    goal = { mucTieu: g, dat: d >= g - 1e-9, chenh: round2_(d - g) };
    if (role === 'student') {
      var st = findStudent_(r.studentId);
      var same = readTable_('KetQua').filter(function (x) { return x.studentId === r.studentId && x.examId === r.examId; });
      var idx = same.map(function (x) { return x.id; }).indexOf(r.id);
      goal.lanTruoc = idx > 0 ? num_(same[idx - 1].diem) : null;
      var max = e ? num_(e.soLanLam) : 0;
      goal.lamLai = !!(e && examStatus_(e).open && (!max || same.length < max));
      if (!goal.dat && st) goal.goiY = suggestExams_(st, r, details);
    }
  }
  var qs = e ? examQuestions_(e.id) : [];
  var reveal = role === 'teacher' || (e && canReveal_(e));
  var byStt = {};
  qs.forEach(function (q) { byStt[q.stt] = q; });
  var view = Object.assign(resultSummary_(r), {
    nhanXet: r.nhanXet, feedback: feedbackFromText_(r.nhanXet), ghiChu: r.ghiChu, reveal: !!reveal,
    revealNote: reveal ? '' : (e && e.hienLoiGiai === 'SAU_HAN' ? 'Đáp án và lời giải sẽ hiện sau khi đề đóng' + (timeOf_(e.ketThuc) ? ' (' + fmtDateTime_(new Date(timeOf_(e.ketThuc))).slice(0, 16) + ')' : '') + '.' : 'Giáo viên không công bố đáp án cho đề này.'),
    breakdown: breakdown_(details), goal: goal,
    items: details.map(function (d) {
      var q = byStt[d.s] || {};
      var it = { stt: d.s, loai: d.l, phan: d.p, chuDe: d.cd, mucDo: d.md, answer: d.a, score: d.sc, max: d.m, nCorrect: d.n };
      if (reveal) {
        it.correct = !!d.c;
        it.noiDung = q.noiDung; it.hinhAnh = q.hinhAnh; it.A = q.A; it.B = q.B; it.C = q.C; it.D = q.D;
        it.dapAn = q.dapAn; it.loiGiai = q.loiGiai;
      }
      return it;
    })
  });
  if (role === 'teacher') Object.assign(view, leaveOut_(r)); // Pha 9: học sinh không thấy số lần rời trang
  if (e && yes_(e.tronPA)) view.tronPA = true;
  return view;
}

function apiMyStats_(req) {
  var st = requireStudent_(req);
  var rs = readTable_('KetQua').filter(function (r) { return r.studentId === st.id; });
  var all = [];
  rs.forEach(function (r) { Array.prototype.push.apply(all, parseJson_(r.chiTiet, [])); });
  var b = breakdown_(all);
  var scores = rs.map(function (r) { return num_(r.diem); });
  return {
    timeline: rs.map(function (r) { return { id: r.id, nopLuc: r.nopLuc, tieuDe: r.tieuDe, diem: num_(r.diem), mucTieu: r.mucTieu === '' ? null : num_(r.mucTieu) }; }),
    count: rs.length,
    avg: scores.length ? round2_(avg_(scores)) : null,
    best: scores.length ? Math.max.apply(null, scores) : null,
    byTopic: b.byTopic, byLevel: b.byLevel, byType: b.byType,
    advice: overallAdvice_(b, scores)
  };
}

function apiLeaderboard_(req) {
  var u = requireUser_(req);
  if (u.role === 'student' && !yes_(getSetting_('HIEN_BANG_XEP_HANG'))) throw new Error('Giáo viên đang tắt bảng xếp hạng.');
  if (u.role === 'student') return xhHocSinh_(req, u.student); // Pha 15: bảng theo loại đề
  var hide = u.role === 'student' && yes_(getSetting_('BXH_AN_TEN'));
  var me = u.role === 'student' ? u.student.id : null;
  var lopFilter = str_(req.lop);
  var rs = readTable_('KetQua');
  var exams = readTable_('DeThi').filter(function (e) { return e.trangThai !== 'NHAP' && (u.role === 'teacher' || examVisibleTo_(e, u.student)); });
  var examIds = exams.map(function (e) { return e.id; });
  rs = rs.filter(function (r) { return examIds.indexOf(r.examId) >= 0 && (!lopFilter || r.lop === lopFilter); });
  var rows;
  if (req.examId) {
    var best = {};
    rs.filter(function (r) { return r.examId === req.examId; }).forEach(function (r) {
      var cur = best[r.studentId];
      if (!cur || num_(r.diem) > num_(cur.diem) || (num_(r.diem) === num_(cur.diem) && num_(r.thoiGianGiay) < num_(cur.thoiGianGiay))) best[r.studentId] = r;
    });
    rows = Object.keys(best).map(function (k) {
      var r = best[k];
      return { studentId: r.studentId, hoTen: r.hoTen, lop: r.lop, diem: num_(r.diem), thoiGianGiay: num_(r.thoiGianGiay), thoiGianLam: r.thoiGianLam };
    }).sort(function (a, b) { return (b.diem - a.diem) || (a.thoiGianGiay - b.thoiGianGiay); });
  } else {
    var per = {};
    rs.forEach(function (r) {
      var k = r.studentId;
      per[k] = per[k] || { studentId: k, hoTen: r.hoTen, lop: r.lop, best: {} };
      per[k].best[r.examId] = Math.max(per[k].best[r.examId] || 0, num_(r.diem));
    });
    rows = Object.keys(per).map(function (k) {
      var p = per[k];
      var vals = Object.keys(p.best).map(function (x) { return p.best[x]; });
      return { studentId: k, hoTen: p.hoTen, lop: p.lop, soDe: vals.length, diem: round2_(avg_(vals)), tong: round2_(vals.reduce(function (s, v) { return s + v; }, 0)) };
    }).sort(function (a, b) { return (b.diem - a.diem) || (b.soDe - a.soDe); });
  }
  var rank = 0, prevKey = null;
  rows.forEach(function (r, i) {
    var key = r.diem + '|' + (r.thoiGianGiay || r.soDe);
    if (key !== prevKey) rank = i + 1;
    prevKey = key;
    r.hang = rank;
    r.laToi = r.studentId === me;
    if (hide && !r.laToi) r.hoTen = shortName_(r.hoTen);
    if (u.role === 'student') delete r.studentId;
  });
  var mine = rows.filter(function (r) { return r.laToi; })[0] || null;
  return {
    exams: exams.map(function (e) { return { id: e.id, tieuDe: e.tieuDe, loaiDe: loaiDe_(e) }; }),
    rows: rows.slice(0, 100), me: mine, total: rows.length
  };
}

/* =====================================================================
 *  CHẤM ĐIỂM (theo cấu trúc đề tốt nghiệp THPT từ 2025)
 *   TN — trắc nghiệm 4 lựa chọn: đúng được trọn điểm câu (mặc định 0,25)
 *   DS — đúng/sai 4 ý: đúng 1/2/3/4 ý được 10%/25%/50%/100% điểm câu (mặc định 1 điểm)
 *   TL — trả lời ngắn: so sánh số (chấp nhận dấu phẩy), có thể đặt sai số; nhiều đáp án cách nhau "|"
 * ===================================================================== */

var DS_SCALE = [0, 0.1, 0.25, 0.5, 1];

function gradeExam_(qs, answers) {
  var items = qs.map(function (q) { return gradeOne_(q, answers[q.stt]); });
  var score = round2_(items.reduce(function (s, g) { return s + g.score; }, 0));
  var max = round2_(items.reduce(function (s, g) { return s + g.max; }, 0));
  return { items: items, score: score, max: max, correctCount: items.filter(function (g) { return g.correct; }).length };
}

function gradeOne_(q, ans) {
  var max = num_(q.diem) || defaultPoint_(q.loai);
  var base = { stt: q.stt, loai: q.loai, phan: q.phan, chuDe: q.chuDe || 'Khác', mucDo: q.mucDo || '', max: max };
  if (q.loai === 'DS') {
    var key = normTF_(q.dapAn).split('');
    var arr = toArr4_(ans);
    var n = 0;
    for (var i = 0; i < 4; i++) if (arr[i] && arr[i] === key[i]) n++;
    return Object.assign(base, {
      answer: arr.map(function (x) { return x || '_'; }).join(''), answered: arr.some(Boolean),
      nCorrect: n, correct: n === 4, score: round2_(max * DS_SCALE[n])
    });
  }
  if (q.loai === 'TL') {
    var a = String(ans == null ? '' : ans).trim();
    var tol = Math.abs(num_(String(q.saiSo || '').replace(',', '.')));
    var ok = a !== '' && String(q.dapAn).split('|').some(function (k) {
      k = k.trim();
      var kn = parseNum_(k), an = parseNum_(a);
      if (!isNaN(kn) && !isNaN(an)) return Math.abs(kn - an) <= tol + 1e-9;
      return k.toLowerCase().replace(/\s+/g, '') === a.toLowerCase().replace(/\s+/g, '');
    });
    return Object.assign(base, { answer: a, answered: a !== '', correct: ok, score: ok ? max : 0 });
  }
  var x = String(ans == null ? '' : ans).toUpperCase().trim();
  var c = String(q.dapAn).toUpperCase().trim();
  var right = x !== '' && x === c;
  return Object.assign(base, { answer: x, answered: x !== '', correct: right, score: right ? max : 0 });
}

function defaultPoint_(loai) { return loai === 'DS' ? 1 : 0.25; }

function normTF_(s) {
  return String(s == null ? '' : s).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS_\-]/g, '');
}

function toArr4_(ans) {
  var arr = [];
  if (Array.isArray(ans)) arr = ans.map(function (x) { return normTF_(x).charAt(0); });
  else if (ans != null) arr = normTF_(ans).split('');
  var out = [];
  for (var i = 0; i < 4; i++) out.push(arr[i] === 'D' || arr[i] === 'S' ? arr[i] : '');
  return out;
}

function parseNum_(s) {
  var t = String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
  return parseFloat(t);
}

/* =====================================================================
 *  TỰ NHẬN XÉT BÀI LÀM
 * ===================================================================== */

var LEVEL_NAMES = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' };
var TYPE_NAMES = { TN: 'Trắc nghiệm nhiều lựa chọn', DS: 'Đúng/Sai', TL: 'Trả lời ngắn' };

function breakdown_(details) {
  function group(keyFn, nameFn) {
    var m = {};
    details.forEach(function (d) {
      var k = keyFn(d);
      if (!k) return;
      m[k] = m[k] || { key: k, name: nameFn(k), score: 0, max: 0, count: 0, correct: 0 };
      m[k].score += num_(d.sc); m[k].max += num_(d.m); m[k].count++; m[k].correct += d.c ? 1 : 0;
    });
    return Object.keys(m).map(function (k) {
      var g = m[k];
      g.score = round2_(g.score); g.max = round2_(g.max);
      g.pct = g.max ? Math.round(g.score / g.max * 100) : 0;
      return g;
    });
  }
  var order = ['NB', 'TH', 'VD', 'VDC'];
  return {
    byTopic: group(function (d) { return d.cd || 'Khác'; }, function (k) { return k; }).sort(function (a, b) { return a.pct - b.pct; }),
    byLevel: group(function (d) { return d.md; }, function (k) { return LEVEL_NAMES[k] || k; })
      .sort(function (a, b) { return order.indexOf(a.key) - order.indexOf(b.key); }),
    byType: group(function (d) { return d.l; }, function (k) { return TYPE_NAMES[k] || k; })
      .sort(function (a, b) { return ['TN', 'DS', 'TL'].indexOf(a.key) - ['TN', 'DS', 'TL'].indexOf(b.key); })
  };
}

/**
 * Sinh nhận xét tự động. Mỗi dòng có tiền tố [+] điểm mạnh, [!] cần khắc phục, [i] thông tin, [>] lời khuyên.
 */
function buildFeedback_(qs, graded, ctx) {
  var lines = [];
  var pct = graded.max ? graded.score / graded.max * 100 : 0;
  var d10 = round2_(pct / 10);
  var level = pct >= 90 ? 'Xuất sắc' : pct >= 80 ? 'Giỏi' : pct >= 65 ? 'Khá' : pct >= 50 ? 'Trung bình' : 'Cần cố gắng nhiều hơn';
  lines.push('[i] Kết quả: ' + fmtNum_(d10) + '/10 điểm — xếp loại ' + level + '. Đúng hoàn toàn ' + graded.correctCount + '/' + qs.length + ' câu.');

  var details = graded.items.map(function (g) { return { sc: g.score, m: g.max, c: g.correct, cd: g.chuDe, md: g.mucDo, l: g.loai }; });
  var b = breakdown_(details);

  // Theo dạng câu
  b.byType.forEach(function (t) {
    var items = graded.items.filter(function (g) { return g.loai === t.key; });
    if (t.key === 'TN') lines.push((t.pct >= 70 ? '[+] ' : t.pct < 50 ? '[!] ' : '[i] ') + 'Phần trắc nghiệm nhiều lựa chọn: đúng ' + t.correct + '/' + t.count + ' câu.');
    if (t.key === 'DS') {
      var ideas = items.reduce(function (s, g) { return s + (g.nCorrect || 0); }, 0);
      var almost = items.filter(function (g) { return g.nCorrect === 3; }).length;
      lines.push((t.pct >= 70 ? '[+] ' : t.pct < 50 ? '[!] ' : '[i] ') + 'Phần Đúng/Sai: đúng ' + ideas + '/' + (items.length * 4) + ' ý, được ' + fmtNum_(t.score) + '/' + fmtNum_(t.max) + ' điểm.');
      if (almost) lines.push('[>] Có ' + almost + ' câu Đúng/Sai chỉ sai đúng 1 ý (mất một nửa số điểm của câu). Đọc kĩ từng mệnh đề, chú ý các từ "luôn", "chỉ", "tỉ lệ thuận", đơn vị và dấu.');
    }
    if (t.key === 'TL') lines.push((t.pct >= 70 ? '[+] ' : t.pct < 50 ? '[!] ' : '[i] ') + 'Phần trả lời ngắn: đúng ' + t.correct + '/' + t.count + ' câu.');
  });

  // Theo mức độ
  b.byLevel.forEach(function (l) {
    if (l.key === 'NB' && l.pct < 75) lines.push('[!] Còn mất điểm ở câu Nhận biết (' + l.pct + '%). Nên ôn lại định nghĩa, công thức, đơn vị cơ bản — đây là phần điểm dễ lấy nhất.');
    if (l.key === 'TH' && l.pct < 60) lines.push('[!] Câu Thông hiểu mới đạt ' + l.pct + '%. Cần hiểu bản chất hiện tượng thay vì chỉ thuộc công thức.');
    if ((l.key === 'VD' || l.key === 'VDC') && l.pct >= 75) lines.push('[+] Làm tốt câu ' + l.name + ' (' + l.pct + '%) — kĩ năng tính toán và vận dụng tốt.');
    if ((l.key === 'VD' || l.key === 'VDC') && l.pct < 40 && l.count >= 1) lines.push('[>] Câu ' + l.name + ' đạt ' + l.pct + '%. Luyện thêm bài tập tính toán nhiều bước, chú ý đổi đơn vị và làm tròn theo yêu cầu.');
  });

  // Theo chủ đề
  var weak = b.byTopic.filter(function (t) { return t.pct < 50 && t.key !== 'Khác'; });
  var strong = b.byTopic.filter(function (t) { return t.pct >= 80 && t.key !== 'Khác'; }).reverse();
  if (strong.length) lines.push('[+] Nắm vững: ' + strong.map(function (t) { return t.name + ' (' + t.pct + '%)'; }).join(', ') + '.');
  if (weak.length) lines.push('[!] Cần ôn lại: ' + weak.map(function (t) { return t.name + ' (' + t.pct + '%)'; }).join(', ') + '.');

  // Bỏ trống
  var blank = graded.items.filter(function (g) { return !g.answered; });
  var blankTN = blank.filter(function (g) { return g.loai === 'TN'; }).length;
  if (blank.length) {
    lines.push('[!] Còn bỏ trống ' + blank.length + ' câu (câu ' + blank.map(function (g) { return g.stt; }).join(', ') + ').');
    if (blankTN) lines.push('[>] Trắc nghiệm không bị trừ điểm khi sai — luôn chọn đáp án cho mọi câu, kể cả khi chưa chắc chắn.');
  }

  // Thời gian
  if (ctx && ctx.limitSec) {
    var r = ctx.usedSec / ctx.limitSec;
    if (r < 0.4 && pct < 70) lines.push('[>] Em nộp bài khá sớm (dùng ' + Math.round(r * 100) + '% thời gian) nhưng điểm chưa cao — hãy dành thời gian còn lại để kiểm tra lại bài.');
    else if (r >= 0.97 && blank.length) lines.push('[>] Em dùng gần hết thời gian mà vẫn còn câu bỏ trống — làm câu dễ trước, đánh dấu câu khó để quay lại sau.');
    else if (r < 0.6 && pct >= 85) lines.push('[+] Làm bài nhanh và chính xác (dùng ' + Math.round(r * 100) + '% thời gian).');
  }

  // Tiến bộ
  if (ctx && ctx.prevSame && ctx.prevSame.length) {
    var last = ctx.prevSame[ctx.prevSame.length - 1];
    var diff = round2_(d10 - last);
    if (diff > 0) lines.push('[+] Tiến bộ ' + fmtNum_(diff) + ' điểm so với lần làm đề này trước đó (' + fmtNum_(last) + ').');
    else if (diff < 0) lines.push('[i] Giảm ' + fmtNum_(-diff) + ' điểm so với lần làm trước (' + fmtNum_(last) + '). Xem lại lời giải các câu sai trước khi làm lại.');
    else lines.push('[i] Bằng điểm lần làm trước (' + fmtNum_(last) + ').');
  } else if (ctx && ctx.prevAll && ctx.prevAll.length >= 2) {
    var a = round2_(avg_(ctx.prevAll));
    lines.push(d10 >= a ? '[+] Cao hơn điểm trung bình các bài trước của em (' + fmtNum_(a) + ').' : '[i] Thấp hơn điểm trung bình các bài trước của em (' + fmtNum_(a) + ').');
  }

  if (ctx && ctx.goal != null) {
    var gap = round2_(ctx.goal - d10);
    lines.push(gap <= 0 ? '[+] Mục tiêu ' + fmtNum_(ctx.goal) + ' điểm: ĐẠT' + (gap < 0 ? ' (vượt ' + fmtNum_(-gap) + ' điểm)' : '') + '.'
      : '[!] Mục tiêu ' + fmtNum_(ctx.goal) + ' điểm: chưa đạt, còn thiếu ' + fmtNum_(gap) + ' điểm.');
  }
  if (pct >= 90) lines.push('[>] Rất tốt! Thử sức với đề khó hơn hoặc giới hạn thời gian ngắn hơn để rèn tốc độ.');
  else if (weak.length) lines.push('[>] Gợi ý: xem lời giải các câu sai, ôn lại lí thuyết chủ đề "' + weak[0].name + '" rồi làm lại đề để củng cố.');
  return { text: lines.join('\n'), lines: lines };
}

function feedbackFromText_(text) {
  var map = { '+': 'good', '!': 'warn', 'i': 'info', '>': 'tip' };
  return String(text || '').split('\n').filter(String).map(function (l) {
    var m = l.match(/^\[(.)\]\s*(.*)$/);
    return m ? { type: map[m[1]] || 'info', text: m[2] } : { type: 'info', text: l };
  });
}

function overallAdvice_(b, scores) {
  var out = [];
  if (!scores.length) return ['Em chưa làm bài nào. Hãy bắt đầu với một đề đang mở!'];
  var weak = b.byTopic.filter(function (t) { return t.pct < 60 && t.key !== 'Khác' && t.count >= 2; }).slice(0, 3);
  var strong = b.byTopic.filter(function (t) { return t.pct >= 80 && t.key !== 'Khác' && t.count >= 2; }).reverse().slice(0, 3);
  if (strong.length) out.push('Điểm mạnh: ' + strong.map(function (t) { return t.name; }).join(', ') + '.');
  if (weak.length) out.push('Nên ưu tiên ôn: ' + weak.map(function (t) { return t.name + ' (' + t.pct + '%)'; }).join(', ') + '.');
  if (scores.length >= 3) {
    var n = Math.min(3, Math.floor(scores.length / 2));
    var early = avg_(scores.slice(0, n)), late = avg_(scores.slice(-n));
    var d = round2_(late - early);
    if (d > 0.2) out.push('Xu hướng tiến bộ: trung bình ' + n + ' bài gần nhất cao hơn ' + fmtNum_(d) + ' điểm so với ' + n + ' bài đầu tiên.');
    else if (d < -0.2) out.push('Điểm gần đây giảm ' + fmtNum_(-d) + ' so với giai đoạn đầu — hãy xem lại các câu sai thường gặp.');
    else out.push('Điểm số ổn định qua các bài.');
  }
  var nb = b.byLevel.filter(function (l) { return l.key === 'NB'; })[0];
  if (nb && nb.pct < 80) out.push('Câu Nhận biết mới đạt ' + nb.pct + '% — ôn chắc lí thuyết cơ bản để không mất điểm dễ.');
  return out;
}

/* =====================================================================
 *  GIÁO VIÊN
 * ===================================================================== */

/** Gộp các lần gọi khi giáo viên mở trang quản trị. Không gồm học sinh (có PIN) và kết quả (lớn). */
function apiAdminBootstrap_(req) {
  var u = requireTeacher_(req);
  return { me: { role: 'teacher', email: u.email }, overview: apiAdminOverview_(req), exams: apiAdminListExams_(req), v: APP_VERSION };
}

function apiAdminOverview_(req) {
  requireTeacher_(req);
  var rs = readTable_('KetQua');
  var sts = readTable_('HocSinh');
  var exams = readTable_('DeThi');
  var today = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy');
  return {
    sheetUrl: ss_().getUrl(),
    version: APP_VERSION,
    counts: {
      students: sts.filter(function (s) { return s.trangThai !== 'KHOA'; }).length,
      exams: exams.length,
      openExams: exams.filter(function (e) { return examStatus_(e).open; }).length,
      results: rs.length,
      today: rs.filter(function (r) { return String(r.nopLuc).indexOf(today) === 0; }).length
    },
    avg: rs.length ? round2_(avg_(rs.map(function (r) { return num_(r.diem); }))) : null,
    recent: rs.slice(-15).reverse().map(resultSummary_),
    passwordIsDefault: false,
    googleReady: !!getSetting_('GOOGLE_CLIENT_ID'),
    soatDem: reviewDemSaved_(), // Pha 8 vòng 2 (G-1): số câu cần soát lần lập gần nhất (null nếu chưa có)
    canNhac: canNhacDem_(), // Pha 12: số em cần nhắc (đệm 10 phút)
    hoiDap: hdDemGv_(Date.now()), // Pha 16: số câu hỏi cần thầy xem / chưa ai giảng quá 24 giờ
    thuong: (function () { try { return tdTongQuan_(Date.now()); } catch (e) { return null; } })() // Pha 17: Đỉnh / Bứt phá 7 ngày qua
  };
}

function apiAdminListStudents_(req) {
  requireTeacher_(req);
  var rs = readTable_('KetQua');
  var stat = {};
  rs.forEach(function (r) {
    stat[r.studentId] = stat[r.studentId] || { n: 0, sum: 0 };
    stat[r.studentId].n++; stat[r.studentId].sum += num_(r.diem);
  });
  return readTable_('HocSinh').map(function (s) {
    var t = stat[s.id];
    return {
      id: s.id, hoTen: s.hoTen, lop: s.lop, ngaySinh: s.ngaySinh, pin: pinOf_(s), pinRieng: !!String(s.pin || '').trim(),
      email: s.email, trangThai: s.trangThai || 'HOAT_DONG', ngayTao: s.ngayTao,
      soBai: t ? t.n : 0, diemTB: t ? round2_(t.sum / t.n) : null,
      bietDanh: str_(s.bietDanh), bietDanhTen: bdTen_(s), bietDanhDoi: chuoiNgay_(s.bietDanhDoi), bietDanhKhoa: yes_(s.bietDanhKhoa) // Pha 15
    };
  });
}

function apiAdminSaveStudent_(req) {
  requireTeacher_(req);
  var s = req.student || {};
  var hoTen = str_(s.hoTen), lop = str_(s.lop).toUpperCase();
  if (!hoTen || !lop) throw new Error('Cần nhập họ tên và lớp.');
  var ngaySinh = normalizeDob_(s.ngaySinh);
  var pin = String(s.pin || '').replace(/\D/g, '');
  if (pin && pin.length !== 4) throw new Error('PIN riêng phải gồm đúng 4 chữ số.');
  if (!ngaySinh && !pin) throw new Error('Cần ngày sinh (để tạo PIN) hoặc PIN riêng.');
  var email = low_(s.email);
  return withLock_(function () {
    var all = readTable_('HocSinh', { fresh: true });
    if (email && all.some(function (x) { return low_(x.email) === email && x.id !== s.id; })) throw new Error('Email đã được dùng cho học sinh khác.');
    var obj = { hoTen: hoTen, lop: lop, ngaySinh: ngaySinh, pin: pin, email: email, trangThai: s.trangThai === 'KHOA' ? 'KHOA' : 'HOAT_DONG' };
    var cur = s.id ? all.filter(function (x) { return x.id === s.id; })[0] : null;
    if (cur) { updateRow_('HocSinh', cur._row, obj, 'id', cur.id); obj.id = cur.id; }
    else { obj.id = nextStudentId_(all, 0); obj.ngayTao = nowIso_(); appendRows_('HocSinh', [obj]); }
    return obj;
  });
}

/** Thêm nhiều học sinh: rows = [{hoTen, lop, ngaySinh, email}] */
function apiAdminImportStudents_(req) {
  requireTeacher_(req);
  var rows = req.rows || [];
  return withLock_(function () {
    var all = readTable_('HocSinh', { fresh: true });
    var added = [], skipped = [];
    // Trùng = cùng họ tên (không phân biệt hoa thường) + lớp + ngày sinh; tra bảng băm thay vì quét lại cả danh sách mỗi dòng
    var keyOf = function (x) { return low_(x.hoTen) + '\u0001' + x.lop + '\u0001' + normalizeDob_(x.ngaySinh); };
    var seen = {};
    all.forEach(function (x) { seen[keyOf(x)] = 1; });
    rows.forEach(function (r, i) {
      var hoTen = str_(r.hoTen), lop = str_(r.lop).toUpperCase(), ngaySinh = normalizeDob_(r.ngaySinh), email = low_(r.email);
      if (!hoTen || !lop || !ngaySinh) { skipped.push('Dòng ' + (i + 1) + ': thiếu họ tên/lớp/ngày sinh hợp lệ'); return; }
      if (seen[low_(hoTen) + '\u0001' + lop + '\u0001' + ngaySinh]) { skipped.push('Dòng ' + (i + 1) + ': ' + hoTen + ' (' + lop + ') đã có'); return; }
      var hs = { id: nextStudentId_(all, added.length), hoTen: hoTen, lop: lop, ngaySinh: ngaySinh, pin: '', email: email, trangThai: 'HOAT_DONG', ngayTao: nowIso_() };
      added.push(hs);
      seen[keyOf(hs)] = 1;
    });
    appendRows_('HocSinh', added);
    return { added: added.length, skipped: skipped };
  });
}

function apiAdminDeleteStudent_(req) {
  requireTeacher_(req);
  return withLock_(function () {
    var st = readTable_('HocSinh', { fresh: true }).filter(function (x) { return x.id === req.id; })[0];
    if (!st) throw new Error('Không tìm thấy học sinh.');
    deleteRows_('HocSinh', [st._row], 'id', [st.id]);
    var cl = rowsWhere_('CuonLich', 'studentId', st.id); // Pha 23: ghi chú riêng của em xóa cùng
    if (cl.length) deleteRows_('CuonLich', cl.map(function (r) { return r._row; }), 'studentId', cl.map(function () { return st.id; }));
    return true;
  });
}

function apiAdminListExams_(req) {
  requireTeacher_(req);
  var counts = countQuestions_();
  var rs = readTable_('KetQua');
  return readTable_('DeThi').map(function (e) {
    var mine = rs.filter(function (r) { return r.examId === e.id; });
    return Object.assign(examOut_(e), {
      soCau: counts[e.id] || 0, soBai: mine.length,
      diemTB: mine.length ? round2_(avg_(mine.map(function (r) { return num_(r.diem); }))) : null,
      trangThaiText: examStatus_(e).text
    });
  }).reverse();
}

function apiAdminGetExam_(req) {
  requireTeacher_(req);
  var e = findExam_(req.examId);
  if (!e) throw new Error('Không tìm thấy đề.');
  var out = { exam: examOut_(e), questions: examQuestions_(e.id) };
  // Pha 21: câu của đề đã có ở luyện tập (học sinh có thể đã gặp). Chỉ là nhãn, không đọc file kho; lỗi thì vẫn mở được đề.
  try { out.daLuyen = daLuyen_(out.questions.map(function (q) { return q.maKho; })); } catch (x) { out.daLuyen = []; }
  return out;
}

function apiAdminSaveExam_(req) {
  requireTeacher_(req);
  var ex = req.exam || {};
  var qs = req.questions || [];
  if (!str_(ex.tieuDe)) throw new Error('Cần nhập tên đề.');
  qs.forEach(function (q, i) { validateQuestion_(q, i); });
  return withLock_(function () {
    var exams = readTable_('DeThi', { fresh: true });
    var cur = ex.id ? exams.filter(function (x) { return x.id === ex.id; })[0] : null;
    var obj = {
      tieuDe: str_(ex.tieuDe), lop: String(ex.lop || '').split(/[,;]+/).map(function (x) { return x.trim().toUpperCase(); }).filter(String).join(', '),
      moTa: str_(ex.moTa), thoiGian: Math.max(1, num_(ex.thoiGian) || 45),
      trangThai: ['NHAP', 'MO', 'DONG'].indexOf(ex.trangThai) >= 0 ? ex.trangThai : 'NHAP',
      batDau: str_(ex.batDau), ketThuc: str_(ex.ketThuc), soLanLam: Math.max(0, num_(ex.soLanLam)),
      hienLoiGiai: ['NGAY', 'SAU_HAN', 'KHONG'].indexOf(ex.hienLoiGiai) >= 0 ? ex.hienLoiGiai : 'NGAY',
      tronCau: yes_(ex.tronCau) ? 'CO' : 'KHONG', capNhat: nowIso_()
    };
    // Pha 9: trang quản trị cũ không gửi tronPA → giữ giá trị đang có
    if ('tronPA' in ex) obj.tronPA = yes_(ex.tronPA) ? 'CO' : 'KHONG';
    // Pha 15: trang quản trị cũ không gửi loaiDe → giữ giá trị đang có (ô trống = Kiểm tra)
    if ('loaiDe' in ex) obj.loaiDe = loaiDe_(ex);
    // Pha 15: ghi giờ thầy đóng đề (chỉ lúc chuyển sang DONG), mở lại thì xóa
    if (obj.trangThai === 'DONG') { if (!cur || cur.trangThai !== 'DONG' || !str_(cur.dongLuc)) obj.dongLuc = nowIso_(); }
    else if (cur && str_(cur.dongLuc)) obj.dongLuc = '';
    var id;
    if (cur) { id = cur.id; updateRow_('DeThi', cur._row, obj, 'id', cur.id); }
    else {
      id = 'DE' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + Math.floor(Math.random() * 9000 + 1000);
      obj.id = id; obj.ngayTao = nowIso_();
      appendRows_('DeThi', [obj]);
    }
    replaceQuestions_(id, qs.map(function (q, i) { return normalizeQuestion_(Object.assign({}, q, { examId: id, stt: i + 1 }), i); }));
    return { id: id };
  });
}

function apiAdminDeleteExam_(req) {
  requireTeacher_(req);
  return withLock_(function () {
    var e = readTable_('DeThi', { fresh: true }).filter(function (x) { return x.id === req.examId; })[0];
    if (!e) throw new Error('Không tìm thấy đề.');
    replaceQuestions_(e.id, []);
    deleteRows_('DeThi', [e._row], 'id', [e.id]);
    return true;
  });
}

function apiAdminResults_(req) {
  requireTeacher_(req);
  return readTable_('KetQua').filter(function (r) {
    return (!req.examId || r.examId === req.examId) && (!req.lop || r.lop === req.lop) && (!req.studentId || r.studentId === req.studentId);
  }).map(function (r) { return Object.assign(resultSummary_(r), { nhanXet: r.nhanXet, ghiChu: r.ghiChu }, leaveOut_(r)); }).reverse();
}

function apiAdminDeleteResult_(req) {
  requireTeacher_(req);
  return withLock_(function () {
    var r = readTable_('KetQua', { fresh: true }).filter(function (x) { return x.id === req.resultId; })[0];
    if (!r) throw new Error('Không tìm thấy bài làm.');
    deleteRows_('KetQua', [r._row], 'id', [r.id]);
    nbVer_(r.studentId, true); // Pha 7a vòng 2 (V2-1): sổ tay của em đó bỏ ngay câu thuộc bài đã xóa
    return true;
  });
}

function apiAdminExamStats_(req) {
  requireTeacher_(req);
  var e = findExam_(req.examId);
  if (!e) throw new Error('Không tìm thấy đề.');
  var qs = examQuestions_(e.id);
  var rs = readTable_('KetQua').filter(function (r) { return r.examId === e.id && (!req.lop || r.lop === req.lop); });
  var firstOnly = req.mode === 'first';
  if (firstOnly) {
    var seen = {};
    rs = rs.filter(function (r) { if (seen[r.studentId]) return false; seen[r.studentId] = 1; return true; });
  }
  var scores = rs.map(function (r) { return num_(r.diem); });
  var bins = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  scores.forEach(function (s) { bins[Math.min(9, Math.floor(s))]++; });
  var perQ = {};
  qs.forEach(function (q) { perQ[q.stt] = { stt: q.stt, loai: q.loai, chuDe: q.chuDe, mucDo: q.mucDo, dapAn: q.dapAn, noiDung: q.noiDung, n: 0, correct: 0, score: 0, max: 0, blank: 0, choices: {} }; });
  var all = [];
  rs.forEach(function (r) {
    var det = parseJson_(r.chiTiet, []);
    Array.prototype.push.apply(all, det);
    det.forEach(function (d) {
      var p = perQ[d.s];
      if (!p) return;
      p.n++; p.correct += d.c ? 1 : 0; p.score += num_(d.sc); p.max += num_(d.m);
      if (d.a === '' || d.a === '____' || d.a == null) p.blank++;
      else if (d.l === 'TN') p.choices[d.a] = (p.choices[d.a] || 0) + 1;
    });
  });
  var classes = {};
  rs.forEach(function (r) { classes[r.lop] = classes[r.lop] || []; classes[r.lop].push(num_(r.diem)); });
  var sorted = scores.slice().sort(function (a, b) { return a - b; });
  var bd = breakdown_(all);
  return {
    exam: examOut_(e),
    count: rs.length,
    students: Object.keys(rs.reduce(function (m, r) { m[r.studentId] = 1; return m; }, {})).length,
    avg: scores.length ? round2_(avg_(scores)) : null,
    max: scores.length ? sorted[sorted.length - 1] : null,
    min: scores.length ? sorted[0] : null,
    median: scores.length ? round2_(sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : null,
    passRate: scores.length ? Math.round(scores.filter(function (s) { return s >= 5; }).length / scores.length * 100) : null,
    goalRate: (function () {
      var w = rs.filter(function (r) { return r.mucTieu !== '' && r.mucTieu != null; });
      return w.length ? Math.round(w.filter(function (r) { return num_(r.diem) >= num_(r.mucTieu) - 1e-9; }).length / w.length * 100) : null;
    })(),
    bins: bins,
    byClass: Object.keys(classes).sort(sortVi_).map(function (k) { return { lop: k, n: classes[k].length, avg: round2_(avg_(classes[k])) }; }),
    questions: Object.keys(perQ).map(function (k) {
      var p = perQ[k];
      p.pct = p.max ? Math.round(p.score / p.max * 100) : 0;
      p.score = round2_(p.score); p.max = round2_(p.max);
      return p;
    }).sort(function (a, b) { return a.stt - b.stt; }),
    byTopic: bd.byTopic,
    byLevel: bd.byLevel,
    results: rs.map(function (r) { return Object.assign(resultSummary_(r), leaveOut_(r)); }).sort(function (a, b) { return b.diem - a.diem; })
  };
}

/** Bảng điểm: học sinh × đề (điểm cao nhất mỗi đề) */
function apiAdminGradebook_(req) {
  requireTeacher_(req);
  var lop = str_(req.lop);
  var sts = readTable_('HocSinh').filter(function (s) { return !lop || s.lop === lop; })
    .sort(function (a, b) { return sortVi_(a.lop, b.lop) || sortVi_(firstNameKey_(a.hoTen), firstNameKey_(b.hoTen)); });
  var ids = {};
  sts.forEach(function (s) { ids[s.id] = 1; });
  var rs = readTable_('KetQua').filter(function (r) { return ids[r.studentId]; });
  var examIds = {};
  rs.forEach(function (r) { examIds[r.examId] = 1; });
  var exams = readTable_('DeThi').filter(function (e) { return examIds[e.id]; }).map(function (e) { return { id: e.id, tieuDe: e.tieuDe }; });
  var cell = {};
  rs.forEach(function (r) {
    var k = r.studentId + '|' + r.examId;
    var c = cell[k] || { best: -1, n: 0, last: null };
    c.best = Math.max(c.best, num_(r.diem)); c.n++; c.last = num_(r.diem);
    cell[k] = c;
  });
  return {
    exams: exams,
    rows: sts.map(function (s) {
      var scores = {};
      var vals = [];
      exams.forEach(function (e) {
        var c = cell[s.id + '|' + e.id];
        if (c) { scores[e.id] = { best: c.best, n: c.n, last: c.last }; vals.push(c.best); }
      });
      return { id: s.id, hoTen: s.hoTen, lop: s.lop, scores: scores, soDe: vals.length, tb: vals.length ? round2_(avg_(vals)) : null };
    })
  };
}

function apiAdminUploadImage_(req) {
  requireTeacher_(req);
  var data = String(req.base64 || '').replace(/^data:[^,]+,/, '');
  if (!data) throw new Error('Không có dữ liệu ảnh.');
  if (data.length > 6 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa ~4MB).');
  var mime = /^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(req.mime) ? req.mime : 'image/png';
  var blob = Utilities.newBlob(Utilities.base64Decode(data), mime, str_(req.name) || 'hinh.png');
  var file = imageFolder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: 'https://lh3.googleusercontent.com/d/' + file.getId(), id: file.getId() };
}

function imageFolder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('IMAGE_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* tạo lại */ } }
  var f = DriveApp.createFolder('Luyện đề Vật lý — Hình ảnh');
  p.setProperty('IMAGE_FOLDER', f.getId());
  return f;
}

var EDITABLE_SETTINGS = ['TEN_UNG_DUNG', 'TEN_GIAO_VIEN', 'GOOGLE_CLIENT_ID', 'EMAIL_GIAO_VIEN', 'HIEN_BANG_XEP_HANG', 'BXH_AN_TEN', 'GUI_EMAIL_KHI_NOP', 'CHO_LIEN_KET_GOOGLE',
  'KHO_CAU_HOI_ID', 'THU_MUC_HINH_KHO_ID', 'CHO_LUYEN_TAP', 'LUYEN_NHANH', 'BAT_SO_TAY', 'TU_KHOA_DOC_SAI',
  'TU_KHOA_CAN_SOAT', 'CHO_BAO_LOI', // Pha 8 vòng 2 (K-2)
  'CHO_THANH_TICH', 'XP_TOI_DA_NGAY', // Pha 10
  'CHO_NHIEM_VU', // Pha 11
  'CHUOI_NGAY_NGHI', 'NHAC_SAU_NGAY', 'NHAC_XP_TUAN', 'NHAC_MAT_CHUOI', // Pha 12
  'CHO_NHOM', 'NHOM_TU_LAP', 'NHOM_XP_TUAN', // Pha 13
  'CHO_HUY_HIEU', 'HH_NGAY_TET', // Pha 14
  'CHO_XH_XP_TUAN', 'BIET_DANH_TU_CAM', // Pha 15
  'CHO_HOI_DAP', 'CHO_PHONG_HOC', 'HOI_DAP_XP', 'HOI_DAP_XP_NGAY', 'HOI_DAP_TU_CAM', // Pha 16
  'CHO_THUONG_DIEM_CAO', 'DINH_DIEM', 'DINH_TOP', 'BUT_PHA_DIEM', // Pha 17
  'CHO_NUOC_RUT', 'NUOC_RUT_SO_NGAY', 'THI_THU_SO_PHUT', 'THI_THU_CHUONG', // Pha 18
  'CHO_THU_THACH', 'THU_THACH_NGAY', 'THU_THACH_XP_LOP']; // Pha 19

function apiAdminGetSettings_(req) {
  requireTeacher_(req);
  return readTable_('CaiDat').filter(function (r) { return EDITABLE_SETTINGS.indexOf(r.khoa) >= 0; })
    .map(function (r) { return { khoa: r.khoa, giaTri: r.giaTri, ghiChu: r.ghiChu }; });
}

function apiAdminSaveSettings_(req) {
  requireTeacher_(req);
  var s = req.settings || {};
  return withLock_(function () {
    var rows = readTable_('CaiDat', { fresh: true });
    Object.keys(s).forEach(function (k) {
      if (EDITABLE_SETTINGS.indexOf(k) < 0 && k !== 'MAT_KHAU_QUAN_TRI') return;
      var v = str_(s[k]);
      if (k === 'CHUOI_NGAY_NGHI') { var sai = chuoiNghiParse_(v).sai; if (sai.length) throw new Error('Ngày nghỉ chung — không hiểu: ' + sai.join(', ') + '. Ghi dạng 20/11/2026 hoặc 05/02/2027-12/02/2027.'); }
      if (k === 'HH_NGAY_TET' && v && (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v) || chuoiNghiParse_(v).sai.length)) throw new Error('Ngày Tết — ghi dạng 06/02/2027.');
      if (k === 'DINH_DIEM' && v && !(/^\d+([.,]\d+)?$/.test(v) && +v.replace(',', '.') >= 5 && +v.replace(',', '.') <= 10)) throw new Error('Mốc điểm Đỉnh — ghi số từ 5 đến 10, ví dụ 8.5.');
      if (k === 'DINH_TOP' && v && !(/^\d+$/.test(v) && +v <= 20)) throw new Error('Top của lớp — ghi số nguyên từ 0 đến 20 (0 = không xét top).');
      if (k === 'BUT_PHA_DIEM' && v && !(/^\d+([.,]\d+)?$/.test(v) && +v.replace(',', '.') >= 0.25 && +v.replace(',', '.') <= 10)) throw new Error('Mốc Bứt phá — ghi số từ 0.25 đến 10, ví dụ 1.');
      if (k === 'NUOC_RUT_SO_NGAY' && v && !(/^\d+$/.test(v) && +v >= 3 && +v <= 120)) throw new Error('Số ngày nước rút — ghi số nguyên từ 3 đến 120.');
      if (k === 'THI_THU_SO_PHUT' && v && !(/^\d+$/.test(v) && +v >= 10 && +v <= 90)) throw new Error('Thời gian đề thi thử — ghi số phút từ 10 đến 90.');
      if (k === 'THU_THACH_NGAY' && v && !(/^\d+$/.test(v) && +v >= 3 && +v <= 31)) throw new Error('Số ngày học của thử thách tháng — ghi số nguyên từ 3 đến 31.');
      if (k === 'THU_THACH_XP_LOP' && v && !(/^\d+$/.test(v) && +v <= 200)) throw new Error('XP thử thách lớp — ghi số nguyên từ 0 đến 200.');
      if (k === 'MAT_KHAU_QUAN_TRI') { if (!v) return; if (v.length < 6) throw new Error('Mật khẩu cần ít nhất 6 kí tự.'); }
      var r = rows.filter(function (x) { return x.khoa === k; })[0];
      if (r) updateRow_('CaiDat', r._row, { giaTri: v }, 'khoa', k);
      else appendRows_('CaiDat', [{ khoa: k, giaTri: v, ghiChu: '' }]);
      if ((k === 'CHO_PHONG_HOC' || k === 'CHO_NHOM') && v && !yes_(v)) phHuyCho_(); // K-14 (đặc tả §9): tắt phòng → lời hẹn đang chờ coi như hủy
    });
    return true;
  });
}

function notifyTeacher_(r) {
  try {
    if (!yes_(getSetting_('GUI_EMAIL_KHI_NOP'))) return;
    var to = String(getSetting_('EMAIL_GIAO_VIEN') || '').split(/[,;\s]+/).filter(String).join(',');
    if (!to) return;
    MailApp.sendEmail({
      to: to,
      subject: '[Luyện đề] ' + r.hoTen + ' (' + r.lop + ') — ' + fmtNum_(r.diem) + ' điểm — ' + r.tieuDe,
      body: 'Họ tên: ' + r.hoTen + '\nLớp: ' + r.lop + '\nĐề: ' + r.tieuDe + '\nĐiểm: ' + fmtNum_(r.diem) + '/10 (' + fmtNum_(r.diemGoc) + '/' + fmtNum_(r.diemToiDa) + ')' +
        '\nSố câu đúng: ' + r.soCauDung + '/' + r.tongCau + '\nThời gian làm: ' + r.thoiGianLam + '\nNộp lúc: ' + r.nopLuc +
        (r.ghiChu ? '\nGhi chú: ' + r.ghiChu : '') + (r.roiTrang ? '\nRời trang làm bài: ' + r.roiTrang + ' lần, ' + fmtDuration_(r.roiTrangGiay) : '') + '\n\nNhận xét tự động:\n' + String(r.nhanXet).replace(/^\[.\]\s*/gm, '• ') +
        '\n\nXem toàn bộ kết quả: ' + ss_().getUrl()
    });
  } catch (e) { /* không làm hỏng việc nộp bài nếu gửi mail lỗi */ }
}

/* =====================================================================
 *  NGÂN HÀNG CÂU HỎI (Pha 2) — chỉ ĐỌC file "KHO CÂU HỎI VẬT LÝ"
 *   - Đọc kho theo TÊN cột tiêu đề, dựng chỉ mục gọn, đệm 10 phút (chia mảnh, ngưỡng 2 MB).
 *   - Câu đầy đủ đọc theo số hàng, chỉ các hàng được chọn.
 *   - Hình: tìm theo tên file trong thư mục hình của kho, CHÉP sang thư mục web (không đổi quyền file gốc).
 *   - Chỉ câu có đáp án hợp lệ mới dùng được (QUYET-DINH §5); Phần IV bỏ qua.
 * ===================================================================== */

var BANK_SHEET = 'Kho câu hỏi';
/** khóa nội bộ → [tên cột trong kho, bắt buộc?] */
var BANK_COLS = {
  maKho: ['Mã câu', 1], lop: ['Lớp', 1], chuong: ['Chương', 1], bai: ['Bài', 1], dang: ['Dạng câu hỏi', 1],
  mucDo: ['Mức độ', 1], mucDoY: ['Mức độ từng ý (Phần II)', 0], noiDung: ['Nội dung câu hỏi', 1],
  A: ['A / a)', 1], B: ['B / b)', 1], C: ['C / c)', 1], D: ['D / d)', 1], dapAn: ['Đáp án', 1],
  loiGiai: ['Lời giải', 0], hinhVe: ['Hình vẽ', 0], nguon: ['Nguồn', 1], viTri: ['Vị trí trong đề gốc', 1],
  // Pha 8: không bắt buộc (kho thiếu cột vẫn chạy) — chỉ đọc khi mở nhóm "Ghi chú cần kiểm tra" của tab Soát câu
  ghiChuPL: ['Ghi chú phân loại', 0]
};
/** Cột cần để dựng chỉ mục (không đọc Lời giải, Mức độ từng ý… cho nhẹ). */
var BANK_INDEX_KEYS = ['maKho', 'lop', 'chuong', 'bai', 'dang', 'mucDo', 'noiDung', 'A', 'B', 'C', 'D', 'dapAn', 'hinhVe', 'nguon', 'viTri'];
var BANK_INDEX_V = 3;                // Pha 20: chỉ mục v3 (đệm thành nhiều khối) — bản v1, v2 trong đệm bị bỏ qua
var BANK_BLOCK_CHARS = 800000;       // mỗi khối chỉ mục ≤ 800 000 ký tự (khoảng 1 MB)
var BANK_BLOCK_MAX = 12;             // kho lớn hơn thì không đệm (CacheService giữ tối đa 1 000 mảnh cho cả web)
var BANK_CACHE_SECONDS = 600;        // chỉ mục và bản đồ hình: 10 phút
var BANK_INDEX_MAX_BYTES = 2000000;  // một khối chỉ mục lớn hơn 2 MB thì không đệm (vẫn đúng, chậm hơn)
var BANK_WARN_ROWS = 3000;
var BANK_TOM_CHARS = 160;
var BANK_TOM_LOI_CHARS = 80;         // Pha 8: tóm tắt câu chưa có đáp án rút còn 80 ký tự (đặc tả, mục Rủi ro)
var BANK_IMG_PER_CALL = 40;          // mỗi lần gọi chép tối đa 40 hình
var BANK_TIME_LIMIT_MS = 270000;     // dừng ở mốc 4,5 phút (Apps Script giới hạn 6 phút)
var BANK_TIME_MARGIN_MS = 15000;     // chừa thời gian cho một lần chép hình
var BANK_MAX_PICK = 500;
var BANK_LEVELS = { BIET: 'NB', NHANBIET: 'NB', NB: 'NB', HIEU: 'TH', THONGHIEU: 'TH', TH: 'TH', VANDUNG: 'VD', VD: 'VD', VANDUNGCAO: 'VDC', VDC: 'VDC' };
var BANK_LOI = {
  tuLuan: 'Phần IV (tự luận) — chưa hỗ trợ chấm',
  khongRoDang: 'không rõ dạng câu (Phần I/II/III)',
  khongDapAn: 'chưa có đáp án',
  dapAnSai: 'đáp án không đúng định dạng',
  thieuPhuongAn: 'thiếu phương án / ý a–d',
  thieuNoiDung: 'thiếu nội dung'
};

function nowMs_() { return Date.now(); } // kiểm thử thay bằng đồng hồ giả

/* ---------- ánh xạ một hàng kho → câu hỏi web (hàm thuần) ---------- */

/** Phần của câu: "Phần I/II/III/IV – …"; không rõ thì xem mã câu "…-P2-…". */
function bankPart_(dang, maKho) {
  var m = /Ph[aầ]n\s*(IV|III|II|I)(?![IVX])/i.exec(String(dang || ''));
  if (m) return { I: 1, II: 2, III: 3, IV: 4 }[m[1].toUpperCase()];
  m = /-P([1-4])-/i.exec(String(maKho || ''));
  return m ? +m[1] : 0;
}

/** Mức độ: ánh xạ tường minh Biết→NB, Hiểu→TH, Vận dụng→VD, Vận dụng cao→VDC. */
function bankLevel_(m) { return BANK_LEVELS[plain_(m)] || ''; }

/** Đáp án Phần II: "a) Đúng b) Sai…", "a) S b) Đ…", "a) đúng; b) Sai, c) S. d) Đ" → "ĐSSĐ"; thiếu ý → ''. */
function bankTF_(s) {
  var re = /([a-d])\)\s*(Đúng|Sai|Đ|S)(?=[\s,;.]|$)/gi;
  var got = {}, m;
  while ((m = re.exec(String(s || '')))) {
    var k = m[1].toLowerCase();
    if (!got[k]) got[k] = /^s/i.test(m[2]) ? 'S' : 'Đ';
  }
  return got.a && got.b && got.c && got.d ? got.a + got.b + got.c + got.d : '';
}

/** Đáp án Phần III: giữ nguyên chuỗi số (vd "3,0", "-120"); không phải số → ''. */
function bankShort_(s) {
  var t = str_(s).replace(/^'/, '').trim();
  if (!t) return '';
  // nhận cả "1e-7", ".5", ",5", "-0,5" (ô kiểu số rất nhỏ/lớn được Sheet trả về dạng số mũ)
  var ok = t.split('|').every(function (x) { return /^[-+−]?\s*(\d+([.,]\d*)?|[.,]\d+)(e[-+]?\d+)?$/i.test(x.trim()); });
  return ok ? t.replace(/−/g, '-') : '';
}

/** Tên file hình đầu tiên trong ô "Có – L12C2B11-P1-00001.png (02. HÌNH VẼ/Lớp 12)"; không có hình → ''. */
function bankImageName_(s) { return bankImageNames_(s)[0] || ''; }

/**
 * Mọi tên file hình trong ô "Hình vẽ" (R-12, Pha 4): "Có – A.png, B.png (02. HÌNH VẼ/…)" → ["A.png", "B.png"].
 * Tên file có thể chứa dấu cách; các tên cách nhau bằng "," ";" "+" hoặc " và ".
 */
function bankImageNames_(s) {
  var t = str_(s);
  if (!t || /^kh[oô]ng/i.test(t)) return [];
  var IMG = /\.(?:png|jpe?g|gif|webp|svg)$/i;
  var u = t.replace(/^c[oó](?=\s|[–—\-:]|$)\s*[–—\-:]?\s*/i, '').replace(/\s*\([^()]*\)\s*$/, '').trim();
  var parts = u.split(/\s*[,;+]\s*|\s+và\s+/i).map(function (x) { return x.trim(); }).filter(String);
  if (parts.length && parts.every(function (x) { return IMG.test(x) && /^[^\/\\()]+$/.test(x); })) {
    return parts.filter(function (x, i) { return parts.indexOf(x) === i; });
  }
  var out = [], re = /([^\s\/\\()–—,;+]+\.(?:png|jpe?g|gif|webp|svg))/gi, m;
  while ((m = re.exec(t))) if (out.indexOf(m[1]) < 0) out.push(m[1]);
  return out;
}

/** Ô "Hình vẽ" ghi là CÓ hình (dù có đọc được tên file hay không). */
function bankSaysImage_(s) { return /^\s*c[oó](?=\s|[–—\-:]|$)/i.test(str_(s)); }

/** Vị trí trong đề gốc: "P1 – Câu 3", "Mã 101 – P1 Câu 12", "P2 – Câu 1 (trang 3) – file: …". */
function bankPosition_(s) {
  var t = String(s || '');
  var m = /P\s*([1-4])\s*[–—\-:.]?\s*C[aâ]u\s*(\d+)/i.exec(t);
  var f = /file:\s*(.+?)\s*$/i.exec(t);
  return { phan: m ? +m[1] : 0, cau: m ? +m[2] : 0, file: f ? f[1] : '' };
}

/** Chủ đề theo Bài (bỏ tiền tố "Bài N. "); không có Bài thì theo Chương. */
function bankTopic_(bai, chuong) {
  return str_(bai).replace(/^B[aà]i\s*\d+\s*[.:\-–]?\s*/i, '') || str_(chuong).replace(/^Ch[uư][oơ]ng\s*[IVXLC\d]+\s*[.:\-–]?\s*/i, '');
}

/**
 * Hàng kho (object theo khóa BANK_COLS) → { q, loi, coDapAn, hinh }.
 * q = câu hỏi web (null nếu không dùng được); loi = mã lý do bị loại (xem BANK_LOI); hinh = tên file hình.
 * Câu Phần II: dapAn dạng "ĐSSĐ". Hình: hinhAnh để trống, adminBankToQuestions điền URL bản chép.
 */
function bankToQuestion_(row) {
  var r = row || {};
  var phan = bankPart_(r.dang, r.maKho);
  var hinhs = bankImageNames_(r.hinhVe);
  var hinh = hinhs[0] || '';
  var raw = str_(r.dapAn).replace(/^'/, '');
  // hinhThem: hình thứ hai trở đi (R-12) — chép như hình chính, gắn vào cuối nội dung dạng ![](url)
  var out = { q: null, loi: '', coDapAn: false, hinh: hinh, hinhThem: hinhs.slice(1), hinhKhongTen: !hinh && bankSaysImage_(r.hinhVe) };
  if (phan === 4) { out.loi = 'tuLuan'; out.coDapAn = !!raw; return out; }
  if (!phan) { out.loi = 'khongRoDang'; return out; }
  var loai = ['', 'TN', 'DS', 'TL'][phan];
  var dapAn = '';
  if (loai === 'TN') { var c = raw.toUpperCase().replace(/[\s.)]/g, ''); dapAn = /^[ABCD]$/.test(c) ? c : ''; }
  else if (loai === 'DS') dapAn = bankTF_(raw);
  else dapAn = bankShort_(raw);
  out.coDapAn = !!dapAn;
  if (!raw) { out.loi = 'khongDapAn'; return out; }
  if (!dapAn) { out.loi = 'dapAnSai'; return out; }
  var opt = function (k) { return loai === 'TL' ? '' : String(r[k] == null ? '' : r[k]); };
  if (loai !== 'TL' && !['A', 'B', 'C', 'D'].every(function (k) { return str_(r[k]); })) { out.loi = 'thieuPhuongAn'; return out; }
  if (!str_(r.noiDung) && !hinh) { out.loi = 'thieuNoiDung'; return out; }
  out.q = {
    loai: loai, phan: phan, noiDung: String(r.noiDung == null ? '' : r.noiDung), hinhAnh: '',
    A: opt('A'), B: opt('B'), C: opt('C'), D: opt('D'), dapAn: dapAn, diem: '', saiSo: '',
    chuDe: bankTopic_(r.bai, r.chuong), mucDo: bankLevel_(r.mucDo), loiGiai: String(r.loiGiai == null ? '' : r.loiGiai),
    maKho: str_(r.maKho), chuong: str_(r.chuong), bai: str_(r.bai), mucDoY: str_(r.mucDoY), nguon: str_(r.nguon)
  };
  return out;
}

/* ---------- mở kho, đọc theo cột tiêu đề ---------- */

function idFromSetting_(v) {
  var s = str_(v);
  var m = /\/(?:d|folders)\/([\w-]{10,})/.exec(s) || /[?&]id=([\w-]{10,})/.exec(s);
  return m ? m[1] : s;
}

function bankId_() {
  var id = idFromSetting_(getSetting_('KHO_CAU_HOI_ID'));
  if (!id) throw new Error('Chưa cấu hình kho câu hỏi: dán id (hoặc link) file "KHO CÂU HỎI VẬT LÝ" vào CaiDat → KHO_CAU_HOI_ID (hoặc mục Cài đặt).');
  return id;
}

/** Mở kho một lần mỗi request: { sh, col: {khóa: số cột}, lastRow, lastCol }. */
function bankOpen_() {
  if (MEMO_.__kho) return MEMO_.__kho;
  var id = bankId_();
  var ss;
  try { ss = SpreadsheetApp.openById(id); } catch (e) {
    throw new Error('Không mở được kho câu hỏi (' + (e && e.message || e) + '). Kiểm tra KHO_CAU_HOI_ID trong CaiDat; nếu là lần đầu, mở Apps Script và chạy hàm setup() một lần để cấp quyền đọc Drive.');
  }
  var sh = ss.getSheetByName(BANK_SHEET);
  if (!sh) throw new Error('File kho không có trang tính "' + BANK_SHEET + '".');
  var lastCol = sh.getLastColumn(), lastRow = sh.getLastRow();
  var header = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(str_) : [];
  var plainHeader = header.map(plain_);
  var col = {}, missing = [];
  Object.keys(BANK_COLS).forEach(function (k) {
    var name = BANK_COLS[k][0];
    var i = header.indexOf(name);
    if (i < 0) i = plainHeader.indexOf(plain_(name));
    if (i >= 0) col[k] = i + 1;
    else if (BANK_COLS[k][1]) missing.push('"' + name + '"');
  });
  if (missing.length) throw new Error('Trang "' + BANK_SHEET + '" của kho thiếu cột: ' + missing.join(', ') + '. Không đổi tên cột tiêu đề của kho.');
  MEMO_.__kho = { id: id, sh: sh, col: col, lastRow: lastRow, lastCol: lastCol };
  return MEMO_.__kho;
}

/** Đọc các cột `keys` của những hàng liền nhau [start, start+n) — mỗi khối cột liền nhau 1 lần getRange. */
function bankReadBlock_(kho, keys, start, n) {
  var cols = keys.filter(function (k) { return kho.col[k]; }).map(function (k) { return kho.col[k]; })
    .filter(function (c, i, a) { return a.indexOf(c) === i; }).sort(function (a, b) { return a - b; });
  var rows = [];
  for (var i = 0; i < n; i++) rows.push({ _row: start + i });
  var g = 0;
  while (g < cols.length) {
    var e = g;
    while (e + 1 < cols.length && cols[e + 1] === cols[e] + 1) e++;
    var vals = kho.sh.getRange(start, cols[g], n, cols[e] - cols[g] + 1).getValues();
    keys.forEach(function (k) {
      var c = kho.col[k];
      if (c >= cols[g] && c <= cols[e]) for (var r = 0; r < n; r++) rows[r][k] = cell_(vals[r][c - cols[g]]);
    });
    g = e + 1;
  }
  keys.forEach(function (k) { if (!kho.col[k]) rows.forEach(function (o) { o[k] = ''; }); });
  return rows;
}

/** Đọc đầy đủ các hàng cho trước (chỉ những hàng đó), gom thành từng khối hàng liền nhau. */
function bankReadRows_(kho, rowNums) {
  var nums = rowNums.filter(function (r, i, a) { return r >= 2 && r <= kho.lastRow && a.indexOf(r) === i; }).sort(function (a, b) { return a - b; });
  var keys = Object.keys(BANK_COLS).filter(function (k) { return kho.col[k]; });
  var cols = keys.map(function (k) { return kho.col[k]; });
  var c0 = Math.min.apply(null, cols), c1 = Math.max.apply(null, cols);
  var out = {};
  var i = 0;
  while (i < nums.length) {
    var j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    // mỗi khối hàng liền nhau: MỘT lần getRange phủ mọi cột cần
    var vals = kho.sh.getRange(nums[i], c0, j - i + 1, c1 - c0 + 1).getValues();
    vals.forEach(function (row, r) {
      var o = { _row: nums[i] + r };
      Object.keys(BANK_COLS).forEach(function (k) { o[k] = kho.col[k] ? cell_(row[kho.col[k] - c0]) : ''; });
      out[o._row] = o;
    });
    i = j + 1;
  }
  return out;
}

/* ---------- chỉ mục gọn + đệm ---------- */

/**
 * Chỉ mục kho: { id, gid, docLuc, gen, rows:[{maKho,hang,lop,chuong,bai,loai,phan,cau,mucDo,nguon,viTri,coDapAn,coHinh,loi,tom,ky,da}], ten:{nguồn→tên}, khongDem }.
 * Pha 20 (v3): đệm thành bản đầu (bk_<thế hệ>: từ điển, số khối) và các khối hàng bk1_<thế hệ>, bk2_…; thiếu một khối, hoặc khối của
 * lần đọc kho khác (mã "lan" lệch), thì đọc lại kho.
 * Đọc từ đệm (10 phút) nếu có; opts.refresh = đọc lại kho.
 */
function bankIndex_(opts) {
  var refresh = !!(opts && opts.refresh);
  if (!refresh && MEMO_.__bank) return MEMO_.__bank;
  var id = bankId_();
  var cache = scriptCache_();
  var head = null, gen = null;
  if (cache) {
    try {
      gen = refresh ? null : cache.get('bankgen');
      if (!gen) { gen = newGen_(); cache.put('bankgen', gen, GEN_SECONDS); }
      head = 'bk_' + gen;
      if (!refresh) {
        var json = cacheGetChunked_(cache, head);
        var packed = json ? bankJoin_(parseJson_(json, null), id, function (i) { return cacheGetChunked_(cache, 'bk' + i + '_' + gen); }) : null;
        if (packed) { MEMO_.__bank = bankUnpack_(packed); MEMO_.__bank.gen = gen; return MEMO_.__bank; }
      }
    } catch (e) { head = null; }
  }
  var packed2 = bankBuildIndex_();
  var stored = false;
  if (cache && head) {
    try {
      var sp = bankSplit_(packed2);
      // cất các khối trước, bản đầu sau cùng: có bản đầu nghĩa là đã đủ khối
      stored = sp.khoi.length <= BANK_BLOCK_MAX && sp.khoi.every(function (j, i) {
        return cachePutChunked_(cache, 'bk' + (i + 1) + '_' + gen, j, BANK_CACHE_SECONDS, BANK_INDEX_MAX_BYTES);
      }) && cachePutChunked_(cache, head, sp.dau, BANK_CACHE_SECONDS, BANK_INDEX_MAX_BYTES);
    } catch (e) { stored = false; }
  }
  MEMO_.__bank = bankUnpack_(packed2);
  MEMO_.__bank.khongDem = !stored;
  MEMO_.__bank.gen = stored ? gen : null; // đệm phụ của tab Soát câu gắn theo thế hệ chỉ mục
  return MEMO_.__bank;
}

function bankBuildIndex_() {
  var kho = bankOpen_();
  var n = Math.max(0, kho.lastRow - 1);
  var raw = n ? bankReadBlock_(kho, BANK_INDEX_KEYS, 2, n) : [];
  var dict = { lop: [], chuong: [], bai: [], nguon: [] }, pos = { lop: {}, chuong: {}, bai: {}, nguon: {} };
  var put = function (d, v) { if (!(v in pos[d])) { pos[d][v] = dict[d].length; dict[d].push(v); } return pos[d][v]; };
  var rows = [], xs = [];
  raw.forEach(function (o) {
    if (!str_(o.maKho) && !str_(o.noiDung) && !str_(o.dang)) return; // hàng trống
    var c = bankToQuestion_(o);
    var p = bankPosition_(o.viTri);
    var phan = bankPart_(o.dang, o.maKho);
    var src = str_(o.nguon) + (p.file ? ' | ' + p.file : '');
    // Pha 8: vị trí "P<phần> – Câu <n>" khớp phần của câu thì ghi số 0 (giải nén tự dựng lại) cho chỉ mục gọn hơn
    var viTri = p.phan ? (p.phan === phan ? 0 : 'P' + p.phan + ' – Câu ' + p.cau) : str_(o.viTri).slice(0, 40);
    // Pha 8: tom giữ cho MỌI hàng (tìm cả câu bị loại, nghi trùng); ky = chữ ký nội dung; da = đáp án đã chuẩn hóa.
    // Câu chưa có đáp án không vào nhóm nghi trùng nên chỉ giữ tóm tắt ngắn (đủ để tìm theo chữ).
    // Tóm tắt câu bị loại để ở mảng riêng x, chia vào các khối theo thứ tự hàng.
    var tom = String(o.noiDung || '').replace(/\s+/g, ' ').trim().slice(0, c.loi === 'khongDapAn' ? BANK_TOM_LOI_CHARS : BANK_TOM_CHARS);
    if (c.loi) { xs.push(tom); tom = ''; }
    rows.push([str_(o.maKho), o._row, put('lop', str_(o.lop)), put('chuong', str_(o.chuong)), put('bai', str_(o.bai)),
      phan, p.cau, bankLevel_(o.mucDo), put('nguon', src), viTri, c.coDapAn ? 1 : 0, c.hinh || c.hinhKhongTen ? 1 : 0, c.loi, tom,
      bankSig_(o), bankAnswerKey_(o, phan)]);
  });
  var gid = '';
  try { gid = kho.sh.getSheetId(); } catch (e) { gid = ''; }
  return { v: BANK_INDEX_V, id: kho.id, g: gid, docLuc: fmtDateTime_(new Date(nowMs_())), d: dict, r: rows, x: xs };
}

/** Tách chỉ mục để đệm (Pha 20): { dau: JSON bản đầu, khoi: [JSON khối hàng] }; mỗi khối ≤ BANK_BLOCK_CHARS ký tự. */
function bankSplit_(p) {
  var lan = newGen_(), khoi = [], r = [], x = [], dai = 0, xi = 0, xs = p.x || [];
  var dong = function () { khoi.push(JSON.stringify({ lan: lan, r: r, x: x })); r = []; x = []; dai = 0; };
  p.r.forEach(function (a) {
    var tom = a[12] ? xs[xi++] || '' : null;
    var n = JSON.stringify(a).length + (tom == null ? 0 : tom.length + 8);
    if (r.length && dai + n > BANK_BLOCK_CHARS) dong();
    r.push(a); if (tom != null) x.push(tom);
    dai += n + 1;
  });
  if (r.length) dong();
  return { dau: JSON.stringify({ v: p.v, id: p.id, g: p.g, docLuc: p.docLuc, d: p.d, lan: lan, so: khoi.length, n: p.r.length }), khoi: khoi };
}

/** Ghép chỉ mục từ đệm; docKhoi(i) trả JSON khối i (từ 1). Sai phiên bản, khác kho, thiếu khối, lệch lần đọc → null. */
function bankJoin_(dau, id, docKhoi) {
  if (!dau || dau.id !== id || dau.v !== BANK_INDEX_V || !(dau.so >= 0)) return null;
  var r = [], x = [];
  for (var i = 1; i <= dau.so; i++) {
    var k = parseJson_(docKhoi(i), null);
    if (!k || k.lan !== dau.lan || !Array.isArray(k.r) || !Array.isArray(k.x)) return null;
    k.r.forEach(function (a) { r.push(a); });
    k.x.forEach(function (t) { x.push(t); });
  }
  if (r.length !== dau.n) return null;
  return { v: dau.v, id: dau.id, g: dau.g, docLuc: dau.docLuc, d: dau.d, r: r, x: x };
}

/**
 * Chữ ký nội dung (Pha 8, 8 ký tự hex): nội dung + 4 phương án + đáp án, sau fold_ và bỏ mọi khoảng trắng.
 * Kho đổi nội dung → chữ ký khác → dấu "Đã soát" hết hiệu lực.
 */
function bankSig_(o) {
  var s = [o.noiDung, o.A, o.B, o.C, o.D, o.dapAn].map(function (x) { return fold_(x).replace(/\s+/g, ''); }).join('\u0001');
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

/** Đáp án đã chuẩn hóa (Pha 8): P1 "A", P2 "ĐSSĐ", P3 số; đáp án sai dạng thì giữ ô gốc (bỏ khoảng trắng). Cắt 20 ký tự. */
function bankAnswerKey_(o, phan) {
  var raw = str_(o.dapAn).replace(/^'/, '');
  var k = '';
  if (phan === 1) { var c = raw.toUpperCase().replace(/[\s.)]/g, ''); k = /^[ABCD]$/.test(c) ? c : ''; }
  else if (phan === 2) k = bankTF_(raw);
  else if (phan === 3) k = bankShort_(raw).replace(/\s+/g, '');
  return (k || raw.replace(/\s+/g, '')).slice(0, 20);
}

function bankUnpack_(p) {
  var files = {}; // nguồn → số file đề gốc khác nhau (để đặt tên hiển thị)
  p.d.nguon.forEach(function (k) { var b = k.split(' | ')[0]; files[b] = (files[b] || 0) + 1; });
  var ten = {};
  p.d.nguon.forEach(function (k) {
    var parts = k.split(' | ');
    var f = parts[1] ? parts[1].split('/').pop().replace(/\.[a-z0-9]+$/i, '') : '';
    ten[k] = parts[0] + (f && files[parts[0]] > 1 ? ' — ' + f : '');
  });
  var xi = 0, xs = p.x || [];
  var rows = p.r.map(function (a) {
    return {
      maKho: a[0], hang: a[1], lop: p.d.lop[a[2]], chuong: p.d.chuong[a[3]], bai: p.d.bai[a[4]], phan: a[5],
      loai: ['', 'TN', 'DS', 'TL', 'TU'][a[5]] || '', cau: a[6], mucDo: a[7], nguon: p.d.nguon[a[8]], viTri: a[9] === 0 ? 'P' + a[5] + ' – Câu ' + a[6] : a[9],
      coDapAn: !!a[10], coHinh: !!a[11], loi: a[12], tom: (a[12] ? xs[xi++] : a[13]) || '', ky: a[14] || '', da: a[15] || ''
    };
  });
  return { id: p.id, gid: p.g, docLuc: p.docLuc, rows: rows, ten: ten };
}

/** Số đề web đang dùng mỗi mã câu kho (đếm đề, không đếm câu). */
function bankUsage_() {
  var m = {};
  readTable_('CauHoi').forEach(function (q) {
    var k = str_(q.maKho);
    if (!k) return;
    m[k] = m[k] || {};
    m[k][q.examId] = 1;
  });
  var out = {};
  Object.keys(m).forEach(function (k) { out[k] = Object.keys(m[k]).length; });
  return out;
}

function fold_(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function arr_(v) { return (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).map(str_).filter(String); }

/** Lọc câu DÙNG ĐƯỢC theo {lop, chuong[], bai[], loai[], mucDo[], nguon, q, luyenTap: ''|'CHUA'|'CO' (Pha 21)}; withBad = giữ cả câu không dùng được (để đếm lý do bỏ qua). */
function bankFilter_(rows, f, withBad) {
  f = f || {};
  var lop = str_(f.lop), chuong = arr_(f.chuong), bai = arr_(f.bai), loai = arr_(f.loai), muc = arr_(f.mucDo), nguon = str_(f.nguon);
  var q = fold_(str_(f.q));
  var lt = str_(f.luyenTap).toUpperCase(), pool = lt === 'CHUA' || lt === 'CO' ? poolIndex_().byMa : null;
  return rows.filter(function (x) {
    if (x.loi && !withBad) return false;
    if (pool && !!(pool[x.maKho] && pool[x.maKho].bat) !== (lt === 'CO')) return false;
    if (lop && x.lop !== lop) return false;
    if (chuong.length && chuong.indexOf(x.chuong) < 0) return false;
    if (bai.length && bai.indexOf(x.bai) < 0) return false;
    if (loai.length && loai.indexOf(x.loai) < 0) return false;
    if (muc.length && muc.indexOf(x.mucDo) < 0) return false;
    if (nguon && x.nguon !== nguon) return false;
    if (q && fold_(x.tom + ' ' + x.maKho).indexOf(q) < 0) return false;
    return true;
  });
}

function bankItem_(x, b, used) {
  var o = {
    maKho: x.maKho, loai: x.loai, phan: x.phan, mucDo: x.mucDo, lop: x.lop, chuong: x.chuong, bai: x.bai, tom: x.tom,
    coHinh: x.coHinh, nguon: b.ten[x.nguon] || x.nguon, maNguon: x.nguon, viTri: x.viTri, daDung: used[x.maKho] || 0, hang: x.hang
  };
  if (x.loi) { o.loi = x.loi; o.lyDo = BANK_LOI[x.loi] || x.loi; } // chỉ có khi tìm cả câu bị loại (Pha 8)
  var lt = poolIndex_().byMa[x.maKho]; // Pha 21: đang ở luyện tập / đã tắt / chưa đưa vào
  o.luyenTap = lt ? (lt.bat ? 'CO' : 'TAT') : '';
  return o;
}

/** Đường dẫn tới trang tính "Kho câu hỏi" (Pha 8, CHỈ trả cho giáo viên); giao diện ghép "&range=A<hàng>". */
function bankLink_(b) {
  if (!b || !b.id) return '';
  return 'https://docs.google.com/spreadsheets/d/' + b.id + '/edit' + (b.gid !== '' && b.gid != null ? '#gid=' + b.gid : '');
}

/* ---------- API ---------- */

function apiAdminBankMeta_(req) {
  requireTeacher_(req);
  if (req.refresh) {
    bankForgetImageMap_();
    // Pha 8 vòng 2 (K-2): "Đọc lại kho" đọc lại cả CaiDat (giáo viên vừa sửa TU_KHOA_CAN_SOAT / CHO_BAO_LOI trong Sheet)
    bumpGen_('CaiDat');
    delete MEMO_.CaiDat;
  }
  var b = bankIndex_({ refresh: !!req.refresh });
  var ok = b.rows.filter(function (x) { return !x.loi; });
  var theoDang = { TN: 0, DS: 0, TL: 0 }, theoMucDo = { NB: 0, TH: 0, VD: 0, VDC: 0 }, boQua = {};
  ok.forEach(function (x) { theoDang[x.loai]++; if (x.mucDo) theoMucDo[x.mucDo] = (theoMucDo[x.mucDo] || 0) + 1; });
  b.rows.forEach(function (x) { if (x.loi) boQua[x.loi] = (boQua[x.loi] || 0) + 1; });
  var tree = {}, order = [];
  ok.forEach(function (x) {
    var k = x.lop + '\u0001' + x.chuong + '\u0001' + x.bai;
    if (!tree[k]) { tree[k] = { lop: x.lop, chuong: x.chuong, bai: x.bai, dem: { TN: 0, DS: 0, TL: 0 } }; order.push(k); }
    tree[k].dem[x.loai]++;
  });
  var src = {}, srcOrder = [];
  b.rows.forEach(function (x) {
    if (!src[x.nguon]) { src[x.nguon] = { ma: x.nguon, ten: b.ten[x.nguon] || x.nguon, soCau: 0, coDapAn: 0, dungDuoc: 0 }; srcOrder.push(x.nguon); }
    src[x.nguon].soCau++;
    if (x.coDapAn) src[x.nguon].coDapAn++;
    if (!x.loi) src[x.nguon].dungDuoc++;
  });
  var canhBao = [];
  if (b.rows.length > BANK_WARN_ROWS) canhBao.push('Kho có ' + b.rows.length + ' câu (nhiều hơn ' + BANK_WARN_ROWS + ')' + (b.khongDem ? ': chỉ mục quá lớn để nhớ tạm nên mỗi lần lọc sẽ đọc lại kho (chậm hơn).' : '.'));
  return {
    tong: b.rows.length, coDapAn: b.rows.filter(function (x) { return x.coDapAn; }).length, dungDuoc: ok.length,
    theoDang: theoDang, theoMucDo: theoMucDo, boQua: boQua,
    lop: Object.keys(ok.reduce(function (m, x) { m[x.lop] = 1; return m; }, {})).sort(sortVi_),
    cay: order.map(function (k) { return tree[k]; }),
    nguon: srcOrder.map(function (k) { return src[k]; }),
    docLuc: b.docLuc, canhBao: canhBao, gioiHan: BANK_MAX_PICK, link: bankLink_(b)
  };
}

function apiAdminBankList_(req) {
  requireTeacher_(req);
  var b = bankIndex_();
  // Pha 8: caLoi = tìm cả câu bị web loại (có nhãn lý do; giao diện không cho thêm vào giỏ)
  var rows = bankFilter_(b.rows, req.filter, !!(req.caLoi || (req.filter && req.filter.caLoi)));
  var size = Math.max(1, Math.min(100, Math.floor(num_(req.size)) || 20));
  var page = Math.max(1, Math.floor(num_(req.page)) || 1);
  var used = bankUsage_();
  return {
    tong: rows.length, page: page, size: size,
    // Pha 21: số câu của bộ lọc khi không xét ô "Luyện tập" (nút "Đưa cả … câu" tính trên số này)
    tongDua: bankFilter_(b.rows.filter(hangDau_(b)), Object.assign({}, req.filter, { luyenTap: '' })).length,
    items: rows.slice((page - 1) * size, page * size).map(function (x) { return bankItem_(x, b, used); })
  };
}

function apiAdminBankSource_(req) {
  requireTeacher_(req);
  var b = bankIndex_();
  var key = str_(req.nguon);
  var all = b.rows.filter(function (x) { return x.nguon === key; });
  if (!all.length) throw new Error('Không tìm thấy nguồn đề này trong kho.');
  var used = bankUsage_();
  var items = all.filter(function (x) { return !x.loi; })
    .sort(function (a, c) { return (a.phan - c.phan) || (a.cau - c.cau) || (a.hang - c.hang); })
    .map(function (x) { return bankItem_(x, b, used); });
  var PART = ['', 'Phần I', 'Phần II', 'Phần III'];
  var thieu = [];
  [1, 2, 3].forEach(function (p) {
    var have = {}, max = 0;
    all.forEach(function (x) { if (x.phan === p && x.cau) { have[x.cau] = 1; max = Math.max(max, x.cau); } });
    var miss = [];
    for (var i = 1; i <= max; i++) if (!have[i]) miss.push(i);
    if (miss.length) thieu.push({ phan: p, cau: miss, text: PART[p] + ': kho không có câu ' + ranges_(miss) });
  });
  var bad = all.filter(function (x) { return x.loi && x.loi !== 'tuLuan'; });
  return {
    ma: key, ten: b.ten[key] || key, items: items, thieu: thieu,
    khongDapAn: bad.length,
    khongDapAnViTri: bad.slice(0, 60).map(function (x) { return x.viTri + ' (' + (BANK_LOI[x.loi] || x.loi) + ')'; }),
    tuLuan: all.filter(function (x) { return x.loi === 'tuLuan'; }).length,
    daLuyen: demLoai_(all.filter(function (x) { return !x.loi; }), daGap_(b))
  };
}

/** [1,2,3,5,7,8] → "1–3, 5, 7–8" */
function ranges_(a) {
  var out = [], i = 0;
  while (i < a.length) {
    var j = i;
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
    out.push(j > i ? a[i] + '–' + a[j] : String(a[i]));
    i = j + 1;
  }
  return out.join(', ');
}

/** Số ngẫu nhiên có hạt giống (mulberry32) — để ma trận lặp lại được khi truyền seed. */
function rng_(seed) {
  if (seed == null || seed === '') return Math.random;
  var h = 1779033703;
  String(seed).split('').forEach(function (ch) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); });
  var a = h >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function apiAdminBankMatrix_(req) {
  requireTeacher_(req);
  var b = bankIndex_();
  var so = req.so || {};
  var want = {};
  [['TN', 18], ['DS', 4], ['TL', 6]].forEach(function (p) {
    var v = so[p[0]] === undefined || so[p[0]] === '' ? p[1] : Math.floor(num_(so[p[0]]));
    want[p[0]] = Math.max(0, Math.min(500, v));
  });
  if (want.TN + want.DS + want.TL > BANK_MAX_PICK) throw new Error('Ma trận tối đa ' + BANK_MAX_PICK + ' câu (cùng giới hạn với Tạo đề).');
  var pool = bankFilter_(b.rows, { lop: req.lop, chuong: req.chuong, bai: req.bai, mucDo: req.mucDo, nguon: req.nguon, luyenTap: req.luyenTap });
  var used = bankUsage_(), gap = daGap_(b);
  if (str_(req.luyenTap).toUpperCase() === 'CHUA') pool = pool.filter(function (x) { return !gap(x); }); // thầy chỉ muốn câu mới: bỏ cả bản giống hệt, cả câu đã tắt mà từng có em luyện
  var rnd = rng_(req.seed);
  var out = [], chon = [], thieu = { TN: 0, DS: 0, TL: 0 }, coSan = { TN: 0, DS: 0, TL: 0 };
  ['TN', 'DS', 'TL'].forEach(function (t) {
    var c = pool.filter(function (x) { return x.loai === t; })
      // Pha 21: mỗi đề đã dùng tính 1, đã ở luyện tập tính 1; câu còn mới (0) lấy trước
      .map(function (x) { return { x: x, u: (used[x.maKho] || 0) + (gap(x) ? 1 : 0), r: rnd() }; })
      .sort(function (a, z) { return (a.u - z.u) || (a.r - z.r); });
    coSan[t] = c.length;
    thieu[t] = Math.max(0, want[t] - c.length);
    c.slice(0, want[t]).forEach(function (o) { out.push(o.x.maKho); chon.push(o.x); });
  });
  return { maKho: out, thieu: thieu, coSan: coSan, so: want, daLuyen: demLoai_(chon, gap) };
}

/**
 * Câu đầy đủ (đã ánh xạ) cho các mã câu kho, kèm chép hình theo lô.
 * Mỗi lần gọi chép tối đa BANK_IMG_PER_CALL hình hoặc tới mốc 4,5 phút, rồi trả tiepTuc (gọi lại với cursor = tiepTuc).
 */
function apiAdminBankToQuestions_(req) {
  requireTeacher_(req);
  var t0 = nowMs_();
  var codes = arr_(req.maKho).filter(function (k, i, a) { return a.indexOf(k) === i; });
  if (!codes.length) throw new Error('Chưa chọn câu nào.');
  if (codes.length > BANK_MAX_PICK) throw new Error('Mỗi lần chỉ lấy tối đa ' + BANK_MAX_PICK + ' câu.');
  var b = bankIndex_();
  var byCode = {};
  b.rows.forEach(function (x) { if (!byCode[x.maKho]) byCode[x.maKho] = x; });
  var hang = {};
  codes.forEach(function (k) { if (byCode[k]) hang[k] = byCode[k].hang; });
  // Pha 8 (caLoi): "Xem đầy đủ" câu bị web loại — đọc nguyên hàng kho (không chép hình, không vào đề)
  var caLoi = [];
  if (req.caLoi) {
    var bad = codes.filter(function (k) { return byCode[k] && byCode[k].loi; });
    if (bad.length > 20) throw new Error('Mỗi lần chỉ xem tối đa 20 câu bị loại.');
    if (bad.length) {
      var got = bankReadRows_(bankOpen_(), bad.map(function (k) { return byCode[k].hang; }));
      bad.forEach(function (k) {
        var x = byCode[k], row = got[x.hang];
        if (!row || str_(row.maKho) !== k) return;
        caLoi.push({
          maKho: k, hang: x.hang, loi: x.loi, lyDo: BANK_LOI[x.loi] || x.loi, loai: x.loai, phan: x.phan,
          chuong: str_(row.chuong), bai: str_(row.bai), mucDo: bankLevel_(row.mucDo), noiDung: String(row.noiDung == null ? '' : row.noiDung),
          A: String(row.A == null ? '' : row.A), B: String(row.B == null ? '' : row.B), C: String(row.C == null ? '' : row.C), D: String(row.D == null ? '' : row.D),
          dapAnGoc: str_(row.dapAn), loiGiai: String(row.loiGiai == null ? '' : row.loiGiai), hinhVe: str_(row.hinhVe), ghiChuPL: str_(row.ghiChuPL)
        });
      });
      codes = codes.filter(function (k) { return bad.indexOf(k) < 0; });
    }
  }
  var r = codes.length ? bankFetch_(codes, req.cursor, t0) : { picked: [], canhBao: [], tienDo: { xong: 0, tong: 0 }, thieuHinh: [] };
  var out = { questions: r.picked.map(function (p) { return p.q; }), canhBao: r.canhBao, tienDo: r.tienDo, hang: hang };
  if (req.caLoi) out.caLoi = caLoi;
  if (r.tiepTuc == null) out.daLuyen = daLuyen_(codes, b); // Pha 21
  if (r.tiepTuc != null) out.tiepTuc = r.tiepTuc;
  else out.thieuHinh = r.thieuHinh;
  return out;
}

/**
 * Đọc đầy đủ các câu kho `codes` và chép hình theo lô (dùng chung cho Tạo đề và Đưa vào luyện tập).
 * Trả { picked:[{q, hinh, hinhThem, hinhKhongTen}], canhBao, tienDo, tiepTuc?, thieuHinh? (chỉ lượt cuối) }.
 */
function bankFetch_(codes, cursorIn, t0) {
  var canhBao = [];
  var picked = bankPick_(codes, canhBao);
  // Hình: danh sách tên theo thứ tự câu (hình chính rồi hình thêm — R-12)
  var names = [];
  picked.forEach(function (p) {
    [p.hinh].concat(p.hinhThem || []).forEach(function (n) { if (n && names.indexOf(n) < 0) names.push(n); });
  });
  var props = PropertiesService.getScriptProperties();
  var known = props.getProperties() || {}; // đọc Script Properties MỘT lần mỗi lượt
  var folder = null;
  var cursor = Math.max(0, Math.floor(num_(cursorIn)) || 0);
  var copied = 0, i = cursor, tiepTuc = null;
  for (; i < names.length; i++) {
    var name = names[i];
    if (known['IMG_' + name]) continue;
    if (copied >= BANK_IMG_PER_CALL || nowMs_() - t0 > BANK_TIME_LIMIT_MS - BANK_TIME_MARGIN_MS) { tiepTuc = i; break; }
    try {
      var file = bankImageFile_(name);
      if (!file) continue; // cảnh báo ở lượt cuối (theo mã câu)
      if (!folder) folder = imageFolder_();
      var copy = file.makeCopy(bankCopyName_(name), folder); // tên trung tính: không lộ mã câu kho
      copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      props.setProperty('IMG_' + name, copy.getId());
      known['IMG_' + name] = copy.getId();
      copied++;
    } catch (e) {
      canhBao.push('Không chép được hình "' + name + '": ' + (e && e.message || e));
    }
  }
  var url = function (n) { return n && known['IMG_' + n] ? 'https://lh3.googleusercontent.com/d/' + known['IMG_' + n] : ''; };
  picked.forEach(function (p) {
    var u = url(p.hinh);
    if (u) p.q.hinhAnh = u;
    // hình thứ hai trở đi: gắn vào cuối nội dung (giao diện hiện ![](url) thành ảnh)
    (p.hinhThem || []).forEach(function (n) { var x = url(n); if (x) p.q.noiDung += (p.q.noiDung ? '\n' : '') + '![](' + x + ')'; });
  });
  var out = { picked: picked, canhBao: canhBao, tienDo: { xong: tiepTuc == null ? names.length : tiepTuc, tong: names.length } };
  if (tiepTuc != null) { out.tiepTuc = tiepTuc; return out; }
  // Lượt cuối: mọi câu kho ghi "Có" hình mà chưa có hình → cảnh báo theo mã câu (không bỏ sót dù con trỏ nhảy)
  out.thieuHinh = [];
  picked.forEach(function (p) {
    if (p.hinhKhongTen) {
      out.thieuHinh.push(p.q.maKho);
      canhBao.push('Câu ' + p.q.maKho + ': ô "Hình vẽ" ghi Có nhưng không đọc được tên file hình — câu chưa có hình.');
      return;
    }
    var miss = [p.hinh].concat(p.hinhThem || []).filter(function (n) { return n && !url(n); });
    if (miss.length) {
      out.thieuHinh.push(p.q.maKho);
      canhBao.push('Câu ' + p.q.maKho + ': chưa có hình "' + miss.join('", "') + '" (không tìm thấy trên Drive hoặc chưa chép được) — câu chưa đủ hình.');
    }
  });
  return out;
}

/** Tên bản chép công khai: "hinh-<12 ký tự băm có khóa>.<đuôi>" — không lộ mã câu; máy chủ tính lại được từ tên gốc. */
function bankCopyName_(name) {
  var ext = (/\.[a-z0-9]+$/i.exec(name) || ['.png'])[0].toLowerCase();
  var sig = Utilities.computeHmacSha256Signature('img:' + name, secret_());
  var hex = sig.slice(0, 6).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
  return 'hinh-' + hex + ext;
}

/** "Đọc lại kho" cũng bỏ bản đồ tên hình đã nhớ (hình mới thêm vào Drive được tìm thấy ngay). */
function bankForgetImageMap_() {
  try {
    var folderId = idFromSetting_(getSetting_('THU_MUC_HINH_KHO_ID'));
    var cache = scriptCache_();
    if (folderId && cache) cache.remove('bkimg_' + folderId);
    if (MEMO_.__img) delete MEMO_.__img[folderId];
  } catch (e) { /* bỏ qua */ }
}

/** Đọc đầy đủ các câu được chọn (chỉ những hàng đó). Ô mã câu không khớp chỉ mục (kho vừa đổi) → đọc lại chỉ mục một lần. */
function bankPick_(codes, canhBao) {
  var tryOnce = function (b) {
    var byCode = {};
    b.rows.forEach(function (x) { if (!byCode[x.maKho]) byCode[x.maKho] = x; });
    var rowsWanted = codes.map(function (k) { return byCode[k]; }).filter(function (x) { return x && !x.loi; }).map(function (x) { return x.hang; });
    var got = bankReadRows_(bankOpen_(), rowsWanted);
    var res = [], stale = false;
    codes.forEach(function (k) {
      var x = byCode[k];
      if (!x) { res.push({ k: k, miss: 'không có trong kho' }); return; }
      if (x.loi) { res.push({ k: k, miss: BANK_LOI[x.loi] || x.loi }); return; }
      var row = got[x.hang];
      if (!row || str_(row.maKho) !== k) { stale = true; res.push({ k: k, stale: true }); return; }
      var c = bankToQuestion_(row);
      if (!c.q) { res.push({ k: k, miss: BANK_LOI[c.loi] || c.loi }); return; }
      res.push({ k: k, q: c.q, hinh: c.hinh, hinhThem: c.hinhThem, hinhKhongTen: c.hinhKhongTen });
    });
    return { res: res, stale: stale };
  };
  var r = tryOnce(bankIndex_());
  if (r.stale) { delete MEMO_.__kho; r = tryOnce(bankIndex_({ refresh: true })); }
  var out = [];
  r.res.forEach(function (o) {
    if (o.q) out.push(o);
    else canhBao.push('Bỏ qua câu ' + o.k + ': ' + (o.stale ? 'kho vừa thay đổi, không tìm thấy câu' : o.miss) + '.');
  });
  return out;
}

/** Tìm file hình gốc theo tên: trong thư mục THU_MUC_HINH_KHO_ID (đệ quy, có đệm) hoặc trên toàn Drive. */
function bankImageFile_(name) {
  var folderId = idFromSetting_(getSetting_('THU_MUC_HINH_KHO_ID'));
  if (folderId) {
    var id = bankImageMap_(folderId)[name];
    return id ? DriveApp.getFileById(id) : null;
  }
  var it = DriveApp.getFilesByName(name);
  return it.hasNext() ? it.next() : null;
}

/** Bản đồ tên file → id, dựng một lần bằng cách duyệt đệ quy thư mục hình của kho; đệm 10 phút. */
function bankImageMap_(folderId) {
  MEMO_.__img = MEMO_.__img || {};
  if (MEMO_.__img[folderId]) return MEMO_.__img[folderId];
  var cache = scriptCache_();
  var head = 'bkimg_' + folderId;
  if (cache) {
    try { var j = cacheGetChunked_(cache, head); if (j) return (MEMO_.__img[folderId] = JSON.parse(j)); } catch (e) { /* đọc lại */ }
  }
  var map = {};
  var root;
  try { root = DriveApp.getFolderById(folderId); } catch (e) {
    throw new Error('Không mở được thư mục hình của kho (THU_MUC_HINH_KHO_ID): ' + (e && e.message || e));
  }
  var stack = [root];
  while (stack.length) {
    var f = stack.pop();
    var files = f.getFiles();
    while (files.hasNext()) { var file = files.next(); var n = file.getName(); if (!(n in map)) map[n] = file.getId(); }
    var subs = f.getFolders();
    while (subs.hasNext()) stack.push(subs.next());
  }
  if (cache) { try { cachePutChunked_(cache, head, JSON.stringify(map), BANK_CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* bỏ qua */ } }
  MEMO_.__img[folderId] = map;
  return map;
}

/* =====================================================================
 *  SOÁT CÂU (Pha 8) — docs/spec/pha-8-soat-cau.md
 *   - Danh sách câu nên xem lại, 5 nhóm: LOAI (web loại), TRUNG (nghi trùng), KQ (kết quả bất thường),
 *     GHI_CHU (lời giải / "Ghi chú phân loại" có cụm TU_KHOA_CAN_SOAT), BAO_LOI (học sinh báo lỗi).
 *   - File kho CHỈ ĐỌC. Dấu soát ở trang tính SoatCau, báo lỗi ở BaoLoiCau (Sheet web).
 *   - Danh sách không bao giờ chứa đáp án đầy đủ hay lời giải; "Xem đầy đủ" dùng adminBankToQuestions.
 * ===================================================================== */

var REVIEW_NHOM = ['LOAI', 'TRUNG', 'KQ', 'GHI_CHU', 'BAO_LOI'];
var REVIEW_PAGE = 50;                    // 50 câu mỗi trang
var REVIEW_TRUNG_MIN = 0.7;              // Jaccard tập từ của tóm tắt ≥ 0,7 (Q3)
var REVIEW_TRUNG_MAX = 1000;             // hiện tối đa 1 000 cặp nghi trùng (giống nhất trước)
var REVIEW_TRUNG_GOM = 5000;             // vòng 2 (K-1): gom tối đa 5 000 cặp rồi dừng (kho có rất nhiều câu mẫu gần y hệt)
var REVIEW_KQ_MIN_LUOT = 10;             // kết quả bất thường: ≥ 10 lượt làm (Q2)
var REVIEW_KQ_MAX_DUNG = 0.15;           // … và tỉ lệ đúng ≤ 15 %
var REVIEW_KQ_SAI_CUNG = 0.5;            // … hoặc (Phần I) ≥ 50 % lượt chọn cùng một phương án sai
var REVIEW_GC_ROWS = 3000;               // nhóm GHI_CHU: mỗi lần đọc 3 000 hàng × 3 cột của kho
var REVIEW_GC_MAX_HITS = 5000;
var REVIEW_CACHE_SECONDS = 600;          // đệm nhóm GHI_CHU và cặp nghi trùng: 10 phút (theo thế hệ chỉ mục kho)
var REVIEW_NOTE_MAX = 500;
var REVIEW_MARK_MAX = 50;
var REVIEW_TRANG_THAI = { DA_SOAT: 'Đã soát', CAN_SUA: 'Cần sửa' };
var REVIEW_TU_KHOA_MAC_DINH = 'CẦN GV KIỂM TRA; thầy kiểm tra giúp; Chưa tách được phương án';
var REPORT_NOTE_MAX = 300;
var REPORT_PER_DAY = 10;                 // tối đa 10 báo lỗi / ngày / em (Q1)
var REPORT_LY_DO = { DAP_AN: 'đáp án có vẻ sai', THIEU_DU_KIEN: 'đề thiếu dữ kiện', HINH: 'hình lỗi / thiếu hình', KHAC: 'lỗi khác' };
var REPORT_OFF = 'Giáo viên đang tắt chức năng báo lỗi câu.';

/** CHO_BAO_LOI: mặc định CO (Sheet cũ chưa có dòng này cũng coi là bật). */
function reportOn_() {
  var r = readTable_('CaiDat').filter(function (x) { return x.khoa === 'CHO_BAO_LOI'; })[0];
  return !r || str_(r.giaTri) === '' ? true : yes_(r.giaTri);
}

/** Các cụm cần soát (đã fold_, gộp khoảng trắng). Sheet cũ chưa có dòng TU_KHOA_CAN_SOAT → dùng mặc định. */
function reviewKeywords_() {
  var r = readTable_('CaiDat').filter(function (x) { return x.khoa === 'TU_KHOA_CAN_SOAT'; })[0];
  var raw = r ? String(r.giaTri == null ? '' : r.giaTri) : REVIEW_TU_KHOA_MAC_DINH;
  var seen = {};
  return raw.split(';').map(function (s) { return str_(s); }).filter(function (s) {
    var k = fold_(s).replace(/\s+/g, ' ');
    if (!s || seen[k]) return false;
    seen[k] = 1;
    return true;
  }).map(function (s) { return { goc: s, f: fold_(s).replace(/\s+/g, ' ') }; });
}

function hashStr_(s) {
  var h = 0x811c9dc5;
  s = String(s);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

/** Tập từ (đã fold_, xếp tăng) của một đoạn tóm tắt. */
function reviewTokens_(s) {
  var m = {};
  fold_(s).replace(/\$/g, ' ').split(/[^a-z0-9]+/).forEach(function (w) { if (w) m[w] = 1; });
  return Object.keys(m).sort();
}

/** Độ giống Jaccard của hai tập từ đã xếp. */
function jaccard_(a, b) {
  if (!a.length && !b.length) return 1;
  var i = 0, j = 0, chung = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { chung++; i++; j++; } else if (a[i] < b[j]) i++; else j++;
  }
  return chung / (a.length + b.length - chung);
}

/**
 * Cặp nghi trùng [maA, maB, %]: cùng bài, cùng phần, cùng đáp án đã chuẩn hóa (khác rỗng), Jaccard ≥ 0,7.
 * Chỉ so trong từng nhóm (bài, phần, đáp án). Mã câu trùng (R-4) không tham gia.
 * Vòng 2 (K-1, R-8): gom tối đa REVIEW_TRUNG_GOM cặp (mỗi nhóm tối đa REVIEW_TRUNG_MAX) rồi giữ REVIEW_TRUNG_MAX cặp
 * giống nhất — kho có hàng nghìn câu gần như y hệt thì dừng sớm, không so hết mọi cặp.
 */
function reviewPairs_(rows, dup) {
  var groups = {}, order = [];
  rows.forEach(function (x) {
    if (!x.da || !x.phan || !x.maKho || dup[x.maKho]) return;
    var k = x.bai + '\u0001' + x.phan + '\u0001' + x.da;
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(x);
  });
  var pairs = [], du = false;
  for (var g = 0; g < order.length && pairs.length < REVIEW_TRUNG_GOM; g++) {
    var xs = groups[order[g]];
    if (xs.length < 2) continue;
    var tk = xs.map(function (x) { return reviewTokens_(x.tom); });
    // Lọc tiền tố (thuật toán All-Pairs): xếp từ theo độ hiếm trong nhóm; hai câu giống ≥ 0,7 chắc chắn có chung
    // ít nhất một từ trong |x| − ⌈0,7·|x|⌉ + 1 từ hiếm nhất của mỗi câu → chỉ so các cặp như vậy (nhanh hơn so mọi cặp).
    var freq = {};
    tk.forEach(function (a) { a.forEach(function (w) { freq[w] = (freq[w] || 0) + 1; }); });
    var inv = {}, trongNhom = 0, het = false;
    for (var i = 0; i < xs.length && !het; i++) {
      var a = tk[i];
      if (!a.length) continue;
      var ord = a.slice().sort(function (u, v) { return (freq[u] - freq[v]) || (u < v ? -1 : u > v ? 1 : 0); });
      var pre = ord.length - Math.ceil(REVIEW_TRUNG_MIN * ord.length - 1e-9) + 1;
      var cand = {}, list = [];
      for (var t = 0; t < pre; t++) (inv[ord[t]] || []).forEach(function (j) { if (!cand[j]) { cand[j] = 1; list.push(j); } });
      list.sort(function (u, v) { return u - v; });
      for (var c = 0; c < list.length; c++) {
        var j = list[c], la = a.length, lb = tk[j].length;
        if (Math.min(la, lb) < REVIEW_TRUNG_MIN * Math.max(la, lb)) continue; // không thể đạt 0,7
        var s = jaccard_(tk[j], a);
        if (s >= REVIEW_TRUNG_MIN && xs[i].maKho !== xs[j].maKho) {
          pairs.push([xs[j].maKho, xs[i].maKho, Math.round(s * 100)]);
          if (++trongNhom >= REVIEW_TRUNG_MAX || pairs.length >= REVIEW_TRUNG_GOM) { het = true; du = true; break; }
        }
      }
      for (var t2 = 0; t2 < pre; t2++) (inv[ord[t2]] = inv[ord[t2]] || []).push(i);
    }
  }
  if (pairs.length >= REVIEW_TRUNG_GOM) du = true;
  pairs.sort(function (p, q) { return q[2] - p[2]; });
  if (pairs.length > REVIEW_TRUNG_MAX) { pairs = pairs.slice(0, REVIEW_TRUNG_MAX); du = true; }
  return { p: pairs, du: du };
}

/* ---------- "nền" danh sách soát (vòng 2, R-2): tính một lần cho mỗi thế hệ chỉ mục kho, đệm 10 phút ----------
 * { v, id, gid, docLuc, cay, rows: { mã: bản ghi }, loai: [hàng LOAI], pairs, du, dup: { mã: [hàng…] }, gen }
 * Bản ghi câu (mảng gọn): [hàng, lớp, chương, bài, phần, loại, tóm tắt, chữ ký]. Bấm chip / đổi trang / đánh dấu
 * chỉ đọc nền này (không đọc lại chỉ mục kho), kể cả khi chỉ mục quá lớn để đệm (khi đó nền vẫn sống tới "Đọc lại kho").
 */
var REVIEW_BASE_V = 1;

var REVIEW_LOAI_CAU = ['', 'TN', 'DS', 'TL', 'TU'];
/** Bản ghi gọn của một câu; put (nếu có) đổi lớp/chương/bài thành số thứ tự trong từ điển của nền. */
function reviewRec_(x, put) {
  return [x.hang, put ? put('lop', x.lop) : x.lop, put ? put('chuong', x.chuong) : x.chuong, put ? put('bai', x.bai) : x.bai, x.phan, x.tom, x.ky];
}
function reviewObj_(ma, r, d) {
  if (!r) return null;
  var v = function (k, i) { return d ? d[k][r[i]] : r[i]; };
  return { maKho: ma, hang: r[0], lop: v('lop', 1), chuong: v('chuong', 2), bai: v('bai', 3), phan: r[4], loai: REVIEW_LOAI_CAU[r[4]] || '', tom: r[5], ky: r[6] };
}

function reviewBase_() {
  if (MEMO_.__rvb) return MEMO_.__rvb;
  var cache = scriptCache_(), gen = null, id = bankId_();
  if (cache) { try { gen = cache.get('bankgen'); } catch (e) { gen = null; } }
  if (gen) {
    try {
      var c = parseJson_(cacheGetChunked_(cache, 'rvb_' + gen), null);
      if (c && c.v === REVIEW_BASE_V && c.id === id) { c.gen = gen; return (MEMO_.__rvb = c); }
    } catch (e) { /* dựng lại */ }
  }
  var b = bankIndex_();
  if (cache) { try { gen = cache.get('bankgen'); } catch (e) { gen = null; } }
  var cnt = {};
  b.rows.forEach(function (x) { if (x.maKho) (cnt[x.maKho] = cnt[x.maKho] || []).push(x.hang); });
  var dup = {};
  Object.keys(cnt).forEach(function (k) { if (cnt[k].length > 1) dup[k] = cnt[k]; });
  var base = { v: REVIEW_BASE_V, id: b.id, gid: b.gid, docLuc: b.docLuc, cay: [], rows: {}, loai: [], dup: dup, d: { lop: [], chuong: [], bai: [] } };
  var pos = { lop: {}, chuong: {}, bai: {} };
  var put = function (k, v) { if (!pos[k].hasOwnProperty(v)) { pos[k][v] = base.d[k].length; base.d[k].push(v); } return pos[k][v]; };
  var loc = {};
  b.rows.forEach(function (x) {
    var k = x.lop + '\u0001' + x.chuong;
    if (!loc[k]) { loc[k] = 1; base.cay.push({ lop: x.lop, chuong: x.chuong }); }
    var bad = x.loi && x.loi !== 'tuLuan';
    if (!bad && x.maKho && !dup[x.maKho]) return;
    // LOAI: câu web loại; hàng thiếu Mã câu (R-3); mọi hàng của mã câu trùng (R-4)
    base.loai.push(reviewRec_(x, put).concat([x.maKho, bad ? x.loi : '', x.da]));
  });
  var pr = reviewPairs_(b.rows, dup);
  base.pairs = pr.p; base.du = pr.du;
  var need = {};
  base.loai.forEach(function (a) { if (a[7]) need[a[7]] = 1; }); // a[7] = mã câu (N-1)
  pr.p.forEach(function (p) { need[p[0]] = 1; need[p[1]] = 1; });
  b.rows.forEach(function (x) { if (need[x.maKho] && !base.rows[x.maKho]) base.rows[x.maKho] = reviewRec_(x, put); });
  if (gen) { try { cachePutChunked_(cache, 'rvb_' + gen, JSON.stringify(base), REVIEW_CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* không đệm */ } }
  base.gen = gen;
  MEMO_.__rvb = base;
  return base;
}

/**
 * Tra bản ghi các mã câu không có sẵn trong nền (câu của nhóm KQ / GHI_CHU / BAO_LOI, dấu soát): đọc chỉ mục kho
 * MỘT lần cho mọi mã thiếu, cất vào đệm phụ "rvbr_<thế hệ>" (cả mã không còn trong kho = 0) để lần sau khỏi đọc lại.
 * → { mã: đối tượng câu | null }
 */
function reviewLookup_(base, mas) {
  var out = {}, miss = [];
  var cache = base.gen ? scriptCache_() : null, key = cache ? 'rvbr_' + base.gen : null;
  var extra = MEMO_.__rvbr;
  if (!extra) {
    extra = {};
    if (key) { try { extra = parseJson_(cacheGetChunked_(cache, key), {}) || {}; } catch (e) { extra = {}; } }
    MEMO_.__rvbr = extra;
  }
  mas.forEach(function (ma) {
    if (!ma || out.hasOwnProperty(ma)) return;
    if (base.rows[ma]) out[ma] = reviewObj_(ma, base.rows[ma], base.d);
    else if (extra.hasOwnProperty(ma)) out[ma] = reviewObj_(ma, extra[ma] || null);
    else { out[ma] = null; miss.push(ma); }
  });
  if (miss.length) {
    var m = {};
    miss.forEach(function (ma) { m[ma] = 1; extra[ma] = 0; });
    bankIndex_().rows.forEach(function (x) { if (m[x.maKho] && !extra[x.maKho]) extra[x.maKho] = reviewRec_(x); });
    miss.forEach(function (ma) { out[ma] = reviewObj_(ma, extra[ma] || null); });
    if (key) { try { cachePutChunked_(cache, key, JSON.stringify(extra), REVIEW_CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* không đệm */ } }
  }
  return out;
}

/** Lượt bỏ trống (R-5): không có câu trả lời, hoặc chỉ toàn "_" (Phần II chưa chọn ý nào). */
function reviewBlank_(a) { return a == null || String(a).replace(/[_\s]/g, '') === ''; }

/**
 * Nhóm KQ — câu đạt ngưỡng (chưa lọc lớp/chương, chưa áp dấu soát): [[mã, lượt, đúng, tn, phương án sai phổ biến, số lượt]].
 * Đếm từ KetQua (mã kho trong trường k, hoặc qua CauHoi theo đề + stt) và KetQuaLuyenTap (k / q).
 * Vòng 2 (R-5): bỏ lượt bỏ trống; mỗi học sinh chỉ tính LƯỢT ĐẦU TIÊN với mỗi câu (theo giờ nộp).
 * Vòng 2 (R-2): đệm theo thế hệ đệm của KetQua, KetQuaLuyenTap, CauHoi (có bài nộp mới / sửa đề → tính lại).
 */
function reviewKqCands_() {
  if (MEMO_.__rvkq) return MEMO_.__rvkq;
  var cache = scriptCache_(), key = null;
  if (cache) {
    var g1 = readGen_(cache, 'KetQua'), g2 = readGen_(cache, 'KetQuaLuyenTap'), g3 = readGen_(cache, 'CauHoi');
    if (g1 && g2 && g3) key = 'rvkq_' + hashStr_(g1 + '|' + g2 + '|' + g3);
  }
  if (key) {
    try { var c = parseJson_(cacheGetChunked_(cache, key), null); if (Array.isArray(c)) return (MEMO_.__rvkq = c); } catch (e) { /* tính lại */ }
  }
  var cq = {};
  readTable_('CauHoi').forEach(function (q) { if (str_(q.maKho)) cq[str_(q.examId) + '#' + num_(q.stt)] = str_(q.maKho); });
  var ev = [];
  readTable_('KetQua').forEach(function (r, i) { ev.push({ r: r, lt: false, t: timeOf_(r.nopLuc), i: i }); });
  readTable_('KetQuaLuyenTap').forEach(function (r, i) { ev.push({ r: r, lt: true, t: timeOf_(r.nopLuc), i: 1e7 + i }); });
  ev.sort(function (p, q) { return (p.t - q.t) || (p.i - q.i); });
  var st = {}, seen = {};
  ev.forEach(function (e) {
    var r = e.r, sid = str_(r.studentId);
    parseJson_(r.chiTiet, []).forEach(function (d) {
      var k;
      if (e.lt) {
        if (d.gone) return;
        var q = str_(d.q);
        k = str_(d.k);
        if (!k && q) k = q.lastIndexOf('#') > 0 ? cq[q.slice(0, q.lastIndexOf('#')) + '#' + num_(q.slice(q.lastIndexOf('#') + 1))] : q;
      } else k = str_(d.k) || cq[str_(r.examId) + '#' + num_(d.s)];
      if (!k || reviewBlank_(d.a)) return;
      var sk = k + '\u0001' + sid;
      if (sid && seen[sk]) return;
      seen[sk] = 1;
      var o = st[k] || (st[k] = { n: 0, dung: 0, tn: false, sai: {} });
      o.n++;
      if (d.c) o.dung++;
      if (d.l === 'TN') {
        o.tn = true;
        var a = str_(d.a).toUpperCase();
        if (!d.c && /^[ABCD]$/.test(a)) o.sai[a] = (o.sai[a] || 0) + 1;
      }
    });
  });
  var out = [];
  Object.keys(st).forEach(function (k) {
    var s = st[k];
    if (s.n < REVIEW_KQ_MIN_LUOT) return;
    var pho = '', nPho = 0;
    Object.keys(s.sai).forEach(function (a) { if (s.sai[a] > nPho) { nPho = s.sai[a]; pho = a; } });
    var cung = s.tn && nPho / s.n >= REVIEW_KQ_SAI_CUNG;
    if (s.dung / s.n <= REVIEW_KQ_MAX_DUNG + 1e-9 || cung) out.push([k, s.n, s.dung, s.tn ? 1 : 0, pho, nPho]);
  });
  if (key) { try { cachePutChunked_(cache, key, JSON.stringify(out), REVIEW_CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* không đệm */ } }
  return (MEMO_.__rvkq = out);
}

/**
 * Nhóm GHI_CHU: đọc cột Mã câu, Lời giải, Ghi chú phân loại của kho theo lô (REVIEW_GC_ROWS hàng), dừng ở mốc BANK_TIME_LIMIT_MS.
 * Trạng thái giữa các lần gọi nằm trong đệm 10 phút (khóa theo thế hệ chỉ mục + danh sách cụm).
 * → { hits: [[maKho, hàng, chỉ số cụm, 'LG'|'PL']], done, next, tong, kw }
 */
function reviewNotes_(base, cursorIn, t0, onlyCached) {
  var kws = reviewKeywords_();
  if (!kws.length) return { hits: [], done: true, next: 0, tong: 0, kw: [] };
  var cache = base.gen ? scriptCache_() : null;
  var key = cache ? 'rvgc_' + base.gen + '_' + hashStr_(kws.map(function (k) { return k.f; }).join(';')) : null;
  var st = null;
  if (key) { try { st = parseJson_(cacheGetChunked_(cache, key), null); } catch (e) { st = null; } }
  if (st && st.done) { st.kw = kws; return st; }
  if (onlyCached) return null;
  var kho = bankOpen_();
  var last = kho.lastRow;
  if (!st || !Array.isArray(st.hits)) {
    var cur = Math.floor(num_(cursorIn));
    st = { hits: [], next: cur >= 2 ? cur : 2, done: false, thieu: cur > 2 }; // đệm bị xóa giữa chừng: đọc tiếp, báo thiếu
  }
  st.tong = Math.max(0, last - 1);
  while (st.next <= last) {
    var n = Math.min(REVIEW_GC_ROWS, last - st.next + 1);
    var rows = bankReadBlock_(kho, ['maKho', 'loiGiai', 'ghiChuPL'], st.next, n);
    rows.forEach(function (o) {
      if (st.hits.length >= REVIEW_GC_MAX_HITS || !str_(o.maKho)) return;
      [['LG', o.loiGiai], ['PL', o.ghiChuPL]].some(function (c) {
        var t = fold_(c[1]).replace(/\s+/g, ' ');
        if (!t) return false;
        for (var i = 0; i < kws.length; i++) if (t.indexOf(kws[i].f) >= 0) { st.hits.push([str_(o.maKho), o._row, i, c[0]]); return true; }
        return false;
      });
    });
    st.next += n;
    if (nowMs_() - t0 > BANK_TIME_LIMIT_MS) break;
  }
  st.done = st.next > last;
  if (key) { try { cachePutChunked_(cache, key, JSON.stringify(st), REVIEW_CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* không đệm */ } }
  st.kw = kws;
  return st;
}

/** Báo lỗi chưa xử lý, gộp theo khóa câu. Lần báo mới nhất so theo thời gian thật (vòng 2, R-7). */
function reviewReports_() {
  var m = {}, order = [];
  readTable_('BaoLoiCau').forEach(function (r) {
    var k = str_(r.khoa);
    if (!k || str_(r.xuLy)) return;
    var o = m[k], t = timeOf_(r.luc);
    if (!o) { o = m[k] = { khoa: k, maKho: str_(r.maKho), em: {}, lyDo: {}, ghiChu: [], luc: str_(r.luc), t: t }; order.push(k); }
    o.em[str_(r.studentId)] = 1;
    var ld = str_(r.lyDo) || 'KHAC';
    o.lyDo[ld] = (o.lyDo[ld] || 0) + 1;
    if (str_(r.ghiChu) && o.ghiChu.length < 5) o.ghiChu.push(String(r.ghiChu).slice(0, REPORT_NOTE_MAX));
    if (t > o.t) { o.t = t; o.luc = str_(r.luc); }
  });
  return order.map(function (k) { return m[k]; });
}

/** Dấu soát: mã → hàng SoatCau (hàng đầu tiên). */
function reviewMarks_(fresh) {
  var m = {};
  readTable_('SoatCau', fresh ? { fresh: true } : null).forEach(function (r) { var k = str_(r.ma); if (k && !m[k]) m[k] = r; });
  return m;
}

/** Câu gõ tay trong đề theo khóa "examId#stt" (null nếu không có). */
function reviewManualQ_(key) {
  var i = key.lastIndexOf('#');
  if (i <= 0) return null;
  var eid = key.slice(0, i), stt = Math.floor(num_(key.slice(i + 1)));
  return examQuestions_(eid).filter(function (q) { return q.stt === stt; })[0] || null;
}

/** Số câu cần soát lần lập gần nhất (G-1): đệm 6 giờ, trang Tổng quan đọc để hiện "Soát câu (N)" ngay khi vào. */
var REVIEW_DEM_SECONDS = 21600;
function reviewDemSaved_() {
  var cache = scriptCache_();
  if (!cache) return null;
  try {
    var d = parseJson_(cache.get('rvdem'), null);
    if (!d) return null;
    d.BAO_LOI = reviewReports_().length; // báo lỗi đếm thật (trang tính nhỏ)
    return d;
  } catch (e) { return null; }
}

function apiAdminReviewList_(req) {
  requireTeacher_(req);
  var t0 = nowMs_();
  var nhom = REVIEW_NHOM.indexOf(str_(req.nhom)) >= 0 ? str_(req.nhom) : 'LOAI';
  var base = reviewBase_();
  var marks = reviewMarks_();
  var lop = str_(req.lop), chuong = str_(req.chuong), hien = !!req.hienDaSoat;
  var pass = function (x) { return x ? (!lop || x.lop === lop) && (!chuong || x.chuong === chuong) : !lop && !chuong; };
  // ky: chữ ký câu hiện có; '' = câu không còn (đã xóa) — dấu soát ghi khi câu đã xóa cũng có ky ''
  var stateOf = function (ma, ky) {
    var mk = marks[ma];
    if (!mk || !REVIEW_TRANG_THAI[str_(mk.trangThai)] || base.dup[ma]) return '';
    return str_(mk.ky) !== str_(ky) ? 'DOI_SAU_SOAT' : str_(mk.trangThai);
  };
  var base1 = function (nh, x, ma) {
    var o = { nhom: nh, ma: ma != null ? ma : x.maKho, hang: x ? x.hang : 0, tom: x ? x.tom : '', lyDo: '', chiTiet: {}, trangThai: '' };
    if (x) { o.lop = x.lop; o.chuong = x.chuong; o.bai = x.bai; o.phan = x.phan; o.loai = x.loai; }
    var st = o.ma ? stateOf(o.ma, x ? x.ky : '') : '';
    o.trangThai = st;
    if (st && marks[o.ma]) { o.ghiChu = str_(marks[o.ma].ghiChu); o.nguoi = str_(marks[o.ma].nguoi); o.capNhat = str_(marks[o.ma].capNhat); }
    return o;
  };
  var shown = function (o) { return o.trangThai !== 'DA_SOAT' || hien; };
  var build = {};
  build.LOAI = function () {
    return base.loai.map(function (a) {
      var ma = a[7], loi = a[8], da = a[9];
      var x = reviewObj_(ma, a, base.d);
      if (!pass(x)) return null;
      var o = base1('LOAI', x), lyDo = [];
      if (!ma) { lyDo.push('thiếu mã câu'); o.chiTiet.thieuMa = true; }
      if (ma && base.dup[ma]) {
        lyDo.push('mã câu trùng ở hàng ' + base.dup[ma].join(', '));
        o.chiTiet.trungMa = base.dup[ma];
      }
      if (loi) { lyDo.push((BANK_LOI[loi] || loi) + (loi === 'dapAnSai' && da ? ': ' + da : '')); o.chiTiet.loi = loi; }
      o.lyDo = lyDo.join('; ');
      return o;
    }).filter(function (o) { return o && shown(o); });
  };
  build.TRUNG = function () {
    var out = [];
    base.pairs.forEach(function (p) {
      var x = reviewObj_(p[0], base.rows[p[0]], base.d), y = reviewObj_(p[1], base.rows[p[1]], base.d);
      if (!x || !y || !(pass(x) || pass(y))) return;
      var o = base1('TRUNG', x), s2 = stateOf(y.maKho, y.ky);
      // cặp ẩn khi CẢ HAI câu "Đã soát" (chữ ký còn khớp); "Cần sửa" / "Đã đổi" của một câu thì cặp vẫn hiện
      var st = [o.trangThai, s2];
      o.trangThai = st[0] === 'DA_SOAT' && st[1] === 'DA_SOAT' ? 'DA_SOAT' : st.indexOf('CAN_SUA') >= 0 ? 'CAN_SUA' : st.indexOf('DOI_SAU_SOAT') >= 0 ? 'DOI_SAU_SOAT' : '';
      o.lyDo = 'giống ' + p[2] + ' % ' + y.maKho;
      o.chiTiet = { ma2: y.maKho, hang2: y.hang, tom2: y.tom, giong: p[2], trangThai1: st[0], trangThai2: st[1] };
      if (shown(o)) out.push(o);
    });
    if (base.du) out.du = true;
    return out;
  };
  build.KQ = function () {
    var cands = reviewKqCands_();
    var byCode = reviewLookup_(base, cands.map(function (c) { return c[0]; }));
    var out = [];
    cands.forEach(function (c) {
      var x = byCode[c[0]];
      if (!x || base.dup[c[0]] || !pass(x)) return;
      var n = c[1], dung = c[2] / n, tn = !!c[3], pho = c[4], nPho = c[5];
      var o = base1('KQ', x);
      var pct = Math.round(dung * 100), ps = Math.round(nPho / n * 100);
      o.lyDo = n + ' lượt, ' + pct + ' % đúng' + (tn && pho ? ', ' + ps + ' % chọn ' + pho : '');
      o.chiTiet = { luot: n, dung: c[2], pctDung: pct, saiPho: tn ? pho : '', pctSai: tn ? ps : 0 };
      if (shown(o)) out.push(o);
    });
    return out.sort(function (p, q) { return (p.chiTiet.pctDung - q.chiTiet.pctDung) || (q.chiTiet.luot - p.chiTiet.luot); });
  };
  build.BAO_LOI = function () {
    var out = [];
    var reps = reviewReports_();
    var byCode = reviewLookup_(base, reps.filter(function (r) { return r.khoa.indexOf('#') < 0; }).map(function (r) { return r.khoa; }));
    reps.forEach(function (r) {
      var x = byCode[r.khoa] || null;
      var o;
      if (x) { if (!pass(x)) return; o = base1('BAO_LOI', x); }
      else {
        if (!pass(null)) return;
        var q = r.khoa.indexOf('#') > 0 ? reviewManualQ_(r.khoa) : null;
        o = base1('BAO_LOI', null, r.khoa);
        if (q) {
          o.tom = String(q.noiDung || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, BANK_TOM_CHARS);
          o.trangThai = stateOf(r.khoa, contentHash_(q));
          o.examId = q.examId; o.stt = q.stt;
          var e = findExam_(q.examId);
          o.tieuDe = e ? e.tieuDe : '';
        } else {
          if (r.khoa.indexOf('#') < 0) o.khongCo = true; // mã kho không còn trong kho
          else o.go = true;                              // câu gõ tay đã rút khỏi đề / đề đã xóa
          // R-1: câu đã xóa thì không so chữ ký (không gắn nhãn "Đã đổi sau khi soát"), giữ nguyên dấu đã ghi
          var mk = marks[r.khoa];
          o.trangThai = mk && REVIEW_TRANG_THAI[str_(mk.trangThai)] ? str_(mk.trangThai) : '';
        }
      }
      var soEm = Object.keys(r.em).length;
      o.lyDo = soEm + ' học sinh báo: ' + Object.keys(r.lyDo).map(function (k) { return (REPORT_LY_DO[k] || k) + (r.lyDo[k] > 1 ? ' (' + r.lyDo[k] + ')' : ''); }).join(', ');
      o.chiTiet = { soEm: soEm, lyDo: r.lyDo, ghiChu: r.ghiChu, luc: r.luc };
      out.push(o); // báo lỗi mới luôn hiện (đánh dấu "Đã soát" đã chuyển các báo lỗi cũ sang DA_XU_LY)
    });
    return out.sort(function (p, q) { return q.chiTiet.soEm - p.chiTiet.soEm; });
  };
  var notes = null;
  build.GHI_CHU = function (cached) {
    notes = reviewNotes_(base, req.cursor, t0, cached);
    if (!notes || !notes.done) return null;
    var seen = {}, mas = [];
    notes.hits.forEach(function (h) { if (!seen[h[0]]) { seen[h[0]] = 1; mas.push(h[0]); } });
    var byCode = reviewLookup_(base, mas);
    seen = {};
    var out = [];
    notes.hits.forEach(function (h) {
      var x = byCode[h[0]];
      if (!x || seen[h[0]] || base.dup[h[0]] || !pass(x)) return;
      seen[h[0]] = 1;
      var o = base1('GHI_CHU', x);
      var cum = (notes.kw[h[2]] || {}).goc || '';
      o.lyDo = (h[3] === 'PL' ? 'Ghi chú phân loại' : 'Lời giải') + ' có “' + cum + '”';
      o.chiTiet = { cum: cum, cot: h[3] };
      if (shown(o)) out.push(o);
    });
    return out.sort(function (p, q) { return p.hang - q.hang; });
  };
  var dem = {}, lists = {};
  REVIEW_NHOM.forEach(function (k) {
    if (k === 'GHI_CHU') return;
    lists[k] = build[k]();
    dem[k] = lists[k].length;
  });
  lists.GHI_CHU = build.GHI_CHU(nhom !== 'GHI_CHU'); // nhóm khác: chỉ đếm khi đã có trong đệm
  dem.GHI_CHU = lists.GHI_CHU ? lists.GHI_CHU.length : null;
  if (!lop && !chuong && !hien) { try { var cc = scriptCache_(); if (cc) cc.put('rvdem', JSON.stringify(dem), REVIEW_DEM_SECONDS); } catch (e) { /* bỏ qua */ } }
  var all = lists[nhom] || [];
  var trang = Math.max(1, Math.floor(num_(req.trang)) || 1);
  var out = {
    nhom: nhom, dem: dem, tong: all.length, trang: trang, size: REVIEW_PAGE, soTrang: Math.max(1, Math.ceil(all.length / REVIEW_PAGE)),
    items: all.slice((trang - 1) * REVIEW_PAGE, trang * REVIEW_PAGE),
    link: bankLink_(base), docLuc: base.docLuc, cay: base.cay, trangThaiTen: REVIEW_TRANG_THAI
  };
  if (lists.TRUNG && lists.TRUNG.du) out.trungDu = REVIEW_TRUNG_MAX;
  if (nhom === 'GHI_CHU' && notes) {
    out.tuKhoa = notes.kw.map(function (k) { return k.goc; });
    if (!notes.done) { out.tiepTuc = notes.next; out.tienDo = { xong: Math.max(0, notes.next - 2), tong: notes.tong }; }
    if (notes.thieu) out.canhBao = 'Bộ nhớ đệm bị xóa giữa chừng: danh sách có thể thiếu câu ở đầu kho. Bấm "↻ Đọc lại kho" để đọc lại từ đầu.';
  }
  return out;
}

/**
 * Đánh dấu soát: { ma (chuỗi hoặc mảng ≤ 50 — cặp nghi trùng gửi 2 mã), trangThai: DA_SOAT | CAN_SUA | '' (bỏ dấu), ghiChu ≤ 500 }.
 * Mỗi mã một hàng SoatCau (ghi theo hàng trong khóa). "Đã soát" chuyển các báo lỗi chưa xử lý của câu sang DA_XU_LY.
 * Vòng 2 (R-1): câu đã bị xóa (câu gõ tay rút khỏi đề, đề đã xóa, mã kho không còn) mà có báo lỗi → vẫn đánh dấu được,
 * ghi chữ ký rỗng. Mã câu trùng trong kho (R-4) → từ chối, phải sửa mã trong kho trước.
 * Ghi chú dài hơn 500 ký tự thì cắt bớt (G-3).
 */
function apiAdminReviewMark_(req) {
  var u = requireTeacher_(req);
  var mas = arr_(req.ma).filter(function (k, i, a) { return a.indexOf(k) === i; });
  if (!mas.length) throw new Error('Chưa chọn câu.');
  if (mas.length > REVIEW_MARK_MAX) throw new Error('Mỗi lần đánh dấu tối đa ' + REVIEW_MARK_MAX + ' câu.');
  var tt = str_(req.trangThai).toUpperCase();
  if (tt && !REVIEW_TRANG_THAI[tt]) throw new Error('Trạng thái soát không hợp lệ.');
  var note = String(req.ghiChu == null ? '' : req.ghiChu).trim().slice(0, REVIEW_NOTE_MAX);
  var base = reviewBase_();
  var byCode = reviewLookup_(base, mas.filter(function (ma) { return ma.indexOf('#') < 0; }));
  var reported = null;
  var kys = mas.map(function (ma) {
    if (base.dup[ma]) throw new Error('Mã câu ' + ma + ' bị trùng ở các hàng ' + base.dup[ma].join(', ') + ' của Sheet kho. Sửa mã câu trong kho rồi bấm "↻ Đọc lại kho".');
    if (byCode[ma]) return byCode[ma].ky;
    var q = ma.indexOf('#') > 0 ? reviewManualQ_(ma) : null;
    if (q) return contentHash_(q);
    if (!reported) { reported = {}; readTable_('BaoLoiCau').forEach(function (r) { reported[str_(r.khoa)] = 1; }); }
    if (reported[ma]) return ''; // câu đã bị xóa nhưng còn báo lỗi
    throw new Error('Không tìm thấy câu ' + ma + ' (kho vừa đổi? Bấm "↻ Đọc lại kho").');
  });
  var nguoi = !u.email || u.email === 'password' ? 'mật khẩu quản trị' : u.email;
  var now = fmtDateTime_(new Date());
  var xuLy = 0;
  withLock_(function () {
    var have = reviewMarks_(true);
    var add = [];
    mas.forEach(function (ma, i) {
      var obj = { ma: ma, ky: kys[i], trangThai: tt, ghiChu: tt ? note : '', nguoi: nguoi, capNhat: now };
      if (have[ma]) updateRow_('SoatCau', have[ma]._row, obj, 'ma', ma);
      else add.push(obj);
    });
    if (add.length) appendRows_('SoatCau', add);
    if (tt === 'DA_SOAT') {
      readTable_('BaoLoiCau', { fresh: true }).forEach(function (r) {
        if (mas.indexOf(str_(r.khoa)) >= 0 && !str_(r.xuLy)) { updateRow_('BaoLoiCau', r._row, { xuLy: 'DA_XU_LY' }, 'khoa', r.khoa); xuLy++; }
      });
    }
  });
  return { n: mas.length, trangThai: tt, xuLy: xuLy };
}

/**
 * Học sinh báo lỗi một câu (Q1): { resultId, stt, lyDo (DAP_AN | THIEU_DU_KIEN | HINH | KHAC), ghiChu ≤ 300 }.
 * Chỉ câu trong bài CỦA EM đã nộp và em ĐÃ ĐƯỢC XEM đáp án theo luật công bố hiện có (canReveal_ với đề thi;
 * bài luyện tập: câu không bị ẩn lời giải). Tối đa 10 báo lỗi/ngày/em; báo lại cùng câu thì cập nhật hàng cũ.
 * Phản hồi không chứa thêm dữ liệu nào.
 */
function apiReportQuestion_(req) {
  var st = requireStudent_(req);
  if (!reportOn_()) throw new Error(REPORT_OFF);
  var lyDo = str_(req.lyDo).toUpperCase();
  if (!REPORT_LY_DO[lyDo]) throw new Error('Hãy chọn lý do báo lỗi.');
  var note = String(req.ghiChu == null ? '' : req.ghiChu).trim().slice(0, REPORT_NOTE_MAX); // G-3: dài quá thì cắt
  var rid = str_(req.resultId), stt = Math.floor(num_(req.stt));
  var KHONG_XEM = 'Câu này chưa được công bố đáp án nên chưa báo lỗi được.';
  var r, d, khoa, maKho = '';
  if (/^LT/.test(rid)) {
    r = rowsWhere_('KetQuaLuyenTap', 'id', rid).filter(function (x) { return x.studentId === st.id; })[0];
    if (!r) throw new Error('Không tìm thấy bài làm của em.');
    if (nrGiuLoiGiai_(r)) throw new Error(KHONG_XEM); // Pha 18, KT-1
    d = parseJson_(r.chiTiet, []).filter(function (x) { return num_(x.s) === stt; })[0];
    if (!d || !d.q || d.gone) throw new Error('Câu này không có trong bài của em.');
    var q = practiceQuestions_([d.q])[d.q];
    if (!q) throw new Error('Câu đã bị gỡ khỏi ngân hàng.');
    if (d.q.indexOf('#') > 0) {
      var e0 = findExam_(d.q.slice(0, d.q.lastIndexOf('#')));
      if (!e0 || (d.h && contentHash_(q) !== d.h)) throw new Error('Câu đã bị gỡ khỏi ngân hàng.');
      if (examLocked_(e0, Date.now())) throw new Error(KHONG_XEM);
    }
    maKho = str_(q.maKho) || str_(d.k);
    if (maKho && blockedBankIds_()[maKho]) throw new Error(KHONG_XEM);
    khoa = maKho || d.q;
  } else {
    r = rowsWhere_('KetQua', 'studentId', st.id).filter(function (x) { return x.id === rid; })[0]; // R-6: chỉ đọc hàng của em
    if (!r) throw new Error('Không tìm thấy bài làm của em.');
    d = parseJson_(r.chiTiet, []).filter(function (x) { return num_(x.s) === stt; })[0];
    if (!d) throw new Error('Câu này không có trong bài của em.');
    var e = findExam_(r.examId);
    if (!e || !canReveal_(e)) throw new Error(KHONG_XEM);
    var q2 = examQuestions_(e.id).filter(function (x) { return x.stt === stt; })[0];
    if (!q2) throw new Error('Câu không còn trong đề.');
    maKho = str_(d.k) || str_(q2.maKho);
    khoa = maKho || (e.id + '#' + stt);
  }
  var today = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy');
  var sameDay = function (v) { var t = timeOf_(v); return !!t && Utilities.formatDate(new Date(t), TZ, 'dd/MM/yyyy') === today; }; // R-7: theo thời gian thật
  var capNhat = false;
  withLock_(function () {
    var mine = readTable_('BaoLoiCau', { fresh: true }).filter(function (x) { return str_(x.studentId) === st.id; });
    var cur = mine.filter(function (x) { return str_(x.khoa) === khoa && !str_(x.xuLy); })[0];
    var homNay = mine.filter(function (x) { return x !== cur && sameDay(x.luc); }).length;
    if (homNay >= REPORT_PER_DAY) throw new Error('Mỗi ngày em báo lỗi được tối đa ' + REPORT_PER_DAY + ' câu. Hẹn em ngày mai nhé.');
    var obj = { khoa: khoa, maKho: maKho, examId: r.examId, stt: stt, studentId: st.id, lyDo: lyDo, ghiChu: note, luc: fmtDateTime_(new Date()), xuLy: '' };
    if (cur) { updateRow_('BaoLoiCau', cur._row, obj, 'khoa', khoa); capNhat = true; }
    else appendRows_('BaoLoiCau', [obj]);
  });
  return { ok: true, capNhat: capNhat };
}

/* =====================================================================
 *  LUYỆN TẬP (Pha 4)
 *   - Pool: trang tính LuyenTap (câu chép từ kho bằng bankToQuestion_). Không bao giờ xóa hàng; "thay" = đặt Bật=KHONG.
 *   - Đệm máy chủ chỉ giữ CHỈ MỤC pool (mã, hàng, lớp, chương, bài, loại, mức độ, bật); câu đầy đủ đọc theo hàng.
 *   - Câu thuộc đề chưa công bố lời giải (NHAP, chưa mở, canReveal_ = false) không xuất hiện ở bất kỳ kiểu luyện tập nào.
 *   - Kết quả ghi KetQuaLuyenTap (không vào bảng xếp hạng / bảng điểm / thống kê đề).
 *   - Học sinh không bao giờ nhận dapAn, loiGiai, maKho trước khi nộp; token 'p' ký HMAC như token 'a'.
 * ===================================================================== */

var POOL_MAX = 3000;              // pool tối đa khoảng 3 000 câu
var PRACTICE_MIN_Q = 5, PRACTICE_MAX_Q = 40;
var PRACTICE_MIN_MIN = 5, PRACTICE_MAX_MIN = 90;
var PRACTICE_WRONG_MAX = 20;
var ROW_RUNS_MAX = 10;          // rowsWhere_: tối đa 10 lần đọc hàng (gộp các khối gần nhau)
var POOL_INDEX_KEYS = ['maKho', 'lop', 'chuong', 'bai', 'loai', 'mucDo', 'bat'];
var PRACTICE_KIEU = { TU_TAO: 'Tự tạo đề', CAU_SAI: 'Luyện câu đã sai', NHANH: 'Đề nhanh', KHAC_PHUC: 'Đề khắc phục', PHONG: 'Đề chung của nhóm', THI_THU: 'Đề thi thử' }; // PHONG: Pha 16, chỉ phát qua phongBatDau; THI_THU: Pha 18, chỉ phát qua thiThuStart
var PRACTICE_OFF = 'Giáo viên đang tắt luyện tập.';
var PART_NAME_ = { TN: 'Phần I', DS: 'Phần II', TL: 'Phần III' };

function practiceOn_() { return yes_(getSetting_('CHO_LUYEN_TAP')); }
function requirePracticeOn_() { if (!practiceOn_()) throw new Error(PRACTICE_OFF); }

/** Khối lớp của học sinh: cụm số ĐẦU của lớp ("12A1"→12); không có số (vd "CLB") → 0 = xem toàn pool. */
function studentGrade_(lop) { var m = /^\s*(\d+)/.exec(str_(lop)); return m ? +m[1] : 0; }
/** Khối lớp của câu trong pool: số trong cột Lớp ("Lớp 12"→12). */
function poolGrade_(lop) { var m = /(\d+)/.exec(str_(lop)); return m ? +m[1] : 0; }

/** Cấu hình đề nhanh từ CaiDat LUYEN_NHANH = "P1,P2,P3,phút" (mặc định 7,1,2,10). */
function quickConf_() {
  var a = String(getSetting_('LUYEN_NHANH') || '').split(/[,;\s]+/).map(function (x) { return Math.floor(num_(x)); });
  var ok = a.length >= 4 && a.slice(0, 3).every(function (x) { return x >= 0 && x <= PRACTICE_MAX_Q; }) && a[0] + a[1] + a[2] > 0 && a[3] > 0;
  return ok ? { TN: a[0], DS: a[1], TL: a[2], phut: Math.min(PRACTICE_MAX_MIN, a[3]) } : { TN: 7, DS: 1, TL: 2, phut: 10 };
}

/** Mã băm ngắn của nội dung câu (FNV-1a 32 bit) — nhận ra câu nhập tay bị sửa / đánh số lại. */
function contentHash_(q) {
  var s = [q.noiDung, q.hinhAnh, q.A, q.B, q.C, q.D, q.dapAn].map(function (x) { return String(x == null ? '' : x); }).join('\u0001');
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

/** Số thứ tự của "Chương IV. …" / "Bài 12. …" (số La Mã hoặc số thường) để xếp cây chương → bài; không có số → rất lớn. */
function topicNo_(s) {
  var m = /^\s*(?:ch[uư][oơ]ng|b[aà]i|ph[aầ]n)?\s*([IVXLC]+|\d+)\b/i.exec(str_(s));
  if (!m) return 1e9;
  if (/^\d+$/.test(m[1])) return +m[1];
  var R = { I: 1, V: 5, X: 10, L: 50, C: 100 }, t = m[1].toUpperCase(), n = 0;
  for (var i = 0; i < t.length; i++) { var v = R[t[i]], w = R[t[i + 1]] || 0; n += v < w ? -v : v; }
  return n;
}

function timeOf_(v) { var d = parseDate_(v); return d ? d.getTime() : 0; }

/* ---------- chặn câu đang thi ---------- */

/** Đề mà câu của nó chưa được công khai: mọi đề chưa đóng (nháp, chưa mở, đang mở) hoặc không công bố lời giải. */
function examLocked_(e, now) {
  if (!e || !e.id) return false;
  // Vòng 2 (R-1): câu chỉ vào luyện tập khi đề ĐÃ ĐÓNG (giáo viên đóng / hết hạn) VÀ canReveal_ = true.
  // Đề NHAP, chưa tới giờ mở, đang mở (mọi chế độ hiện lời giải, kể cả NGAY), đề KHONG: chặn.
  if (!canReveal_(e)) return true;
  if (e.trangThai === 'DONG') return false;
  var t = parseDate_(e.ketThuc);
  if (e.trangThai === 'MO' && t && (now || Date.now()) > t.getTime()) return false;
  return true;
}

/**
 * Tập maKho bị chặn khỏi luyện tập: có trong CauHoi của đề examLocked_. Đệm theo thế hệ DeThi + CauHoi
 * (đổi đề / đổi câu → khóa đệm mới), sống tới mốc giờ mở/đóng gần nhất của một đề (tối đa CACHE_SECONDS).
 */
function blockedBankIds_() {
  if (MEMO_.__blk) return MEMO_.__blk;
  var now = Date.now();
  var cache = scriptCache_(), key = null;
  if (cache) {
    var g1 = readGen_(cache, 'DeThi'), g2 = readGen_(cache, 'CauHoi');
    if (g1 && g2) key = 'blk_' + g1 + '_' + g2;
  }
  if (key) {
    try {
      var o = parseJson_(cache.get(key), null);
      if (o && Array.isArray(o.ids) && now < o.until) return (MEMO_.__blk = toSet_(o.ids));
    } catch (e) { /* tính lại */ }
  }
  var locked = {}, until = now + CACHE_SECONDS * 1000;
  readTable_('DeThi').forEach(function (e) {
    if (examLocked_(e, now)) locked[e.id] = 1;
    [e.batDau, e.ketThuc].forEach(function (v) { var d = parseDate_(v); if (d && d.getTime() > now) until = Math.min(until, d.getTime()); });
  });
  var ids = [];
  var seen = {};
  readTable_('CauHoi').forEach(function (q) {
    var k = str_(q.maKho);
    if (k && locked[q.examId] && !seen[k]) { seen[k] = 1; ids.push(k); }
  });
  if (key) { try { var j = JSON.stringify({ ids: ids, until: until }); if (j.length < CACHE_CHUNK_BYTES) cache.put(key, j, CACHE_SECONDS); } catch (e) { /* bỏ qua */ } }
  return (MEMO_.__blk = seen);
}

function toSet_(a) { var m = {}; a.forEach(function (k) { m[k] = 1; }); return m; }

/* ---------- pool: chỉ mục + đọc theo hàng ---------- */

/** { sh, col:{khóa: số cột}, lastRow, lastCol } của một trang trong SCHEMA; chưa có trang → null. Chỉ ĐỌC (nhớ trong 1 request). */
function sheetInfo_(name) {
  var k = '__si_' + name;
  if (MEMO_[k] !== undefined) return MEMO_[k];
  var sh = ss_().getSheetByName(name);
  if (!sh) return (MEMO_[k] = null);
  var lastCol = sh.getLastColumn(), lastRow = sh.getLastRow();
  var header = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(str_) : [];
  var col = {};
  SCHEMA[name].forEach(function (d) { var i = header.indexOf(d[1]); if (i >= 0) col[d[0]] = i + 1; });
  return (MEMO_[k] = { sh: sh, col: col, lastRow: lastRow, lastCol: lastCol });
}

function poolSheetInfo_() { return sheetInfo_('LuyenTap'); }

/**
 * Các hàng của trang `name` có ô `key` = value (vd mọi bài của MỘT học sinh): đọc riêng cột khóa,
 * rồi chỉ đọc những hàng khớp (R-3: không đọc cả trang KetQua / KetQuaLuyenTap). Nhớ trong 1 request.
 */
function rowsWhere_(name, key, value) {
  value = str_(value);
  var mk = '__rw_' + name + '\u0001' + key + '\u0001' + value;
  if (MEMO_[mk]) return copyRows_(MEMO_[mk]);
  var rows;
  if (MEMO_[name]) rows = readTable_(name).filter(function (r) { return str_(r[key]) === value; }); // bảng đã có trong bộ nhớ
  else {
    var info = sheetInfo_(name);
    rows = [];
    if (info && info.col[key] && info.lastRow >= 2 && value) {
      var vals = info.sh.getRange(2, info.col[key], info.lastRow - 1, 1).getValues();
      var nums = [];
      vals.forEach(function (r, i) { if (str_(cell_(r[0])) === value) nums.push(i + 2); });
      var got = readRowRuns_(info, nums, true);
      rows = nums.map(function (n) {
        var o = got[n] || { _row: n };
        SCHEMA[name].forEach(function (d) { if (!(d[0] in o)) o[d[0]] = ''; });
        return o;
      });
    }
  }
  MEMO_[mk] = rows;
  return copyRows_(rows);
}

/** Chỉ mục pool { rows:[{maKho,hang,lop,chuong,bai,loai,mucDo,bat}], byMa }. Đệm theo thế hệ LuyenTap. */
function poolIndex_(opts) {
  var refresh = !!(opts && opts.refresh);
  if (!refresh && MEMO_.__pool) return MEMO_.__pool;
  if (refresh) delete MEMO_.__si_LuyenTap;
  var cache = scriptCache_(), key = null;
  if (cache) { var gen = readGen_(cache, 'LuyenTap'); if (gen) key = 'pl_' + gen; }
  if (key && !refresh) {
    try {
      var j = cacheGetChunked_(cache, key);
      var p = j ? parseJson_(j, null) : null;
      if (p && p.v === 1) return (MEMO_.__pool = poolUnpack_(p));
    } catch (e) { /* đọc lại */ }
  }
  var packed = poolBuildIndex_();
  if (key) { try { cachePutChunked_(cache, key, JSON.stringify(packed), CACHE_SECONDS, BANK_INDEX_MAX_BYTES); } catch (e) { /* không đệm */ } }
  return (MEMO_.__pool = poolUnpack_(packed));
}

function poolBuildIndex_() {
  var info = poolSheetInfo_();
  var dict = { chuong: [], bai: [] }, pos = { chuong: {}, bai: {} };
  var put = function (d, v) { if (!(v in pos[d])) { pos[d][v] = dict[d].length; dict[d].push(v); } return pos[d][v]; };
  var rows = [];
  if (info && info.col.maKho && info.lastRow >= 2) {
    // chỉ các cột của chỉ mục (không đọc nội dung, đáp án, lời giải)
    bankReadBlock_(info, POOL_INDEX_KEYS, 2, info.lastRow - 1).forEach(function (o) {
      var ma = str_(o.maKho);
      if (!ma) return;
      rows.push([ma, o._row, poolGrade_(o.lop), put('chuong', str_(o.chuong)), put('bai', str_(o.bai)),
        normalizeType_(o.loai), normalizeLevel_(o.mucDo), yes_(o.bat) ? 1 : 0]);
    });
  }
  return { v: 1, d: dict, r: rows };
}

function poolUnpack_(p) {
  var byMa = {};
  var rows = p.r.map(function (a) {
    var x = { maKho: a[0], hang: a[1], lop: a[2], chuong: p.d.chuong[a[3]], bai: p.d.bai[a[4]], loai: a[5], mucDo: a[6], bat: !!a[7] };
    if (!byMa[x.maKho]) byMa[x.maKho] = x;
    return x;
  });
  return { rows: rows, byMa: byMa };
}

/** Đọc đầy đủ các hàng cho trước của trang (info từ poolSheetInfo_), mỗi khối hàng liền nhau 1 lần getRange. */
function readRowRuns_(info, rowNums, merge) {
  var nums = rowNums.filter(function (r, i, a) { return r >= 2 && r <= info.lastRow && a.indexOf(r) === i; }).sort(function (a, b) { return a - b; });
  var keys = Object.keys(info.col);
  var out = {};
  if (!keys.length) return out;
  var cols = keys.map(function (k) { return info.col[k]; });
  var c0 = Math.min.apply(null, cols), c1 = Math.max.apply(null, cols);
  var put = function (row, rowNum) {
    var o = { _row: rowNum };
    keys.forEach(function (k) { o[k] = cell_(row[info.col[k] - c0]); });
    out[rowNum] = o;
  };
  // gom các hàng liền nhau thành khối
  var runs = [], i = 0;
  while (i < nums.length) {
    var j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    runs.push([nums[i], nums[j]]);
    i = j + 1;
  }
  if (merge && runs.length > ROW_RUNS_MAX) {
    // V2-1: quá nhiều khối rời nhau (vd các bài của một học sinh nằm rải rác) → gộp hai khối gần nhau nhất
    // cho tới khi còn ≤ ROW_RUNS_MAX khối; đọc cả vùng gộp rồi chỉ giữ các hàng cần trong bộ nhớ
    var want = toSet_(nums.map(String));
    while (runs.length > ROW_RUNS_MAX) {
      var best = 0;
      for (var g = 1; g < runs.length - 1; g++) if (runs[g + 1][0] - runs[g][1] < runs[best + 1][0] - runs[best][1]) best = g;
      runs.splice(best, 2, [runs[best][0], runs[best + 1][1]]);
    }
    runs.forEach(function (rg) {
      info.sh.getRange(rg[0], c0, rg[1] - rg[0] + 1, c1 - c0 + 1).getValues().forEach(function (row, r) { if (want[rg[0] + r]) put(row, rg[0] + r); });
    });
    return out;
  }
  runs.forEach(function (rg) {
    info.sh.getRange(rg[0], c0, rg[1] - rg[0] + 1, c1 - c0 + 1).getValues().forEach(function (row, r) { put(row, rg[0] + r); });
  });
  return out;
}

/** Hàng LuyenTap → câu hỏi web đã chuẩn hóa (giữ maKho, bat). */
function poolQuestion_(r) {
  var q = normalizeQuestion_({
    loai: r.loai, phan: r.phan, noiDung: r.noiDung, hinhAnh: r.hinhAnh, A: r.A, B: r.B, C: r.C, D: r.D,
    dapAn: r.dapAn, saiSo: r.saiSo, loiGiai: r.loiGiai, mucDo: r.mucDo, chuDe: bankTopic_(r.bai, r.chuong),
    maKho: r.maKho, chuong: r.chuong, bai: r.bai
  }, 0);
  q.bat = yes_(r.bat);
  return q;
}

/** Câu đầy đủ trong pool theo mã: chỉ đọc các hàng đó; ô mã lệch (sửa tay) → đọc lại chỉ mục một lần. */
function poolGet_(codes) {
  var tryOnce = function (idx) {
    var info = poolSheetInfo_();
    var out = {}, stale = false;
    if (!info) return { out: out, stale: false };
    var want = codes.map(function (c) { return idx.byMa[c]; }).filter(Boolean).map(function (x) { return x.hang; });
    var got = readRowRuns_(info, want);
    codes.forEach(function (c) {
      var x = idx.byMa[c];
      if (!x) return;
      var r = got[x.hang];
      if (!r || str_(r.maKho) !== c) { stale = true; return; }
      out[c] = poolQuestion_(r);
    });
    return { out: out, stale: stale };
  };
  var r = tryOnce(poolIndex_());
  if (r.stale) r = tryOnce(poolIndex_({ refresh: true }));
  return r.out;
}

/** Câu của đề theo stt (đã chuẩn hóa). */
function examQuestionAt_(eid, stt) {
  return examQuestions_(eid).filter(function (q) { return q.stt === stt; })[0] || null;
}

/** Câu theo mã câu luyện tập: "maKho" (pool) hoặc "examId#stt" (đề thi). → { qid: câu } (thiếu thì không có khóa). */
function practiceQuestions_(qids) {
  var pool = [], out = {};
  qids.forEach(function (id) {
    var i = id.lastIndexOf('#');
    if (i > 0) {
      var q = examQuestionAt_(id.slice(0, i), Math.floor(num_(id.slice(i + 1))));
      if (q) out[id] = q;
    } else pool.push(id);
  });
  if (pool.length) {
    var got = poolGet_(pool);
    Object.keys(got).forEach(function (k) { out[k] = got[k]; });
  }
  return out;
}

/** Câu học sinh này được luyện: pool đang bật, đúng khối lớp, không bị chặn. */
function practiceCandidates_(st) {
  var g = studentGrade_(st.lop);
  var blocked = blockedBankIds_();
  return poolIndex_().rows.filter(function (x) {
    return x.bat && !blocked[x.maKho] && (!g || !x.lop || x.lop === g) && (x.loai === 'TN' || x.loai === 'DS' || x.loai === 'TL');
  });
}

/** Mã câu (khóa maKho hoặc qid) học sinh đã làm trong các bài luyện. */
function practiceDone_(rows) {
  var m = {};
  rows.forEach(function (r) { parseJson_(r.chiTiet, []).forEach(function (d) { if (d.q) { m[d.q] = 1; if (d.k) m[d.k] = 1; } }); });
  return m;
}

/* ---------- luyện câu đã sai ---------- */

/**
 * Tập câu đã làm chưa trọn điểm (≤ 20, sai gần nhất trước): (a) bài luyện, theo maKho; (b) đề thi chính, theo examId#stt —
 * chỉ đề còn tồn tại và đã công bố lời giải. Câu nhập tay đã bị sửa/đánh số lại (mã băm khác) thì bỏ.
 * Làm đúng ở lần sau (luyện hoặc thi lại) thì rút khỏi tập. → [{ qid, key }]
 */
function wrongList_(st) {
  var events = [];
  rowsWhere_('KetQua', 'studentId', st.id).forEach(function (r) {
    var t = timeOf_(r.nopLuc);
    parseJson_(r.chiTiet, []).forEach(function (d) {
      events.push({ t: t, key: d.k || (r.examId + '#' + d.s), wrong: num_(d.sc) < num_(d.m) - 1e-9, ex: r.examId, s: num_(d.s), k: d.k || '', h: d.h || '' });
    });
  });
  rowsWhere_('KetQuaLuyenTap', 'studentId', st.id).forEach(function (r) {
    if (nrChuaTinh_(r)) return; // Pha 18: thi thử nộp trắng không phải câu sai
    var t = timeOf_(r.nopLuc);
    parseJson_(r.chiTiet, []).forEach(function (d) {
      if (!d.q || d.gone) return;
      events.push({ t: t, key: d.k || d.q, wrong: num_(d.sc) < num_(d.m) - 1e-9, q: d.q, k: d.k || '', h: d.h || '' });
    });
  });
  events.forEach(function (ev, i) { ev.i = i; });
  events.sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); });
  var latest = {};
  events.forEach(function (ev) { latest[ev.key] = ev; });
  var cands = Object.keys(latest).map(function (k) { return latest[k]; }).filter(function (ev) { return ev.wrong; })
    .sort(function (a, b) { return (b.t - a.t) || (b.i - a.i); });
  if (!cands.length) return [];
  var exams = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; });
  var now = Date.now();
  var blocked = blockedBankIds_();
  var pool = poolIndex_();
  var qsOf = {};
  var examQs = function (eid) { return qsOf[eid] || (qsOf[eid] = examQuestions_(eid)); };
  var open = function (eid) { var e = exams[eid]; return !!(e && !examLocked_(e, now)); };
  var resolve = function (ev) {
    if (ev.k) {
      if (blocked[ev.k]) return null;
      var px = pool.byMa[ev.k];
      if (px && px.bat) return ev.k;
      // không còn trong pool: tìm lại trong đề theo mã câu kho (đề sửa, đánh số lại vẫn đúng câu)
      var eid = ev.ex || (ev.q && ev.q.indexOf('#') > 0 ? ev.q.slice(0, ev.q.lastIndexOf('#')) : '');
      if (!eid || !open(eid)) return null;
      var hit = examQs(eid).filter(function (q) { return q.maKho === ev.k; })[0];
      return hit ? eid + '#' + hit.stt : null;
    }
    var qid = ev.ex ? ev.ex + '#' + ev.s : ev.q;
    var cut = qid ? qid.lastIndexOf('#') : -1;
    if (cut <= 0) return null;
    var e2 = qid.slice(0, cut);
    if (!open(e2)) return null;
    var q = examQs(e2).filter(function (x) { return x.stt === Math.floor(num_(qid.slice(cut + 1))); })[0];
    if (!q || q.maKho) return null; // lúc làm là câu nhập tay; nay ô này là câu kho → đề đã đổi
    if (ev.h) return contentHash_(q) === ev.h ? qid : null;
    // dữ liệu trước Pha 4 không có mã băm: chỉ nhận khi đề chưa được sửa sau lần làm
    var cap = timeOf_(exams[e2].capNhat);
    return cap && cap > ev.t ? null : qid;
  };
  var out = [], seen = {};
  for (var i = 0; i < cands.length && out.length < PRACTICE_WRONG_MAX; i++) {
    var qid = resolve(cands[i]);
    if (qid && !seen[qid]) { seen[qid] = 1; out.push({ qid: qid, key: cands[i].key }); }
  }
  return out;
}

/* ---------- API học sinh ---------- */

function apiPracticeMeta_(req) {
  var st = requireStudent_(req);
  requirePracticeOn_();
  var cand = practiceCandidates_(st);
  var tree = {}, order = [];
  cand.forEach(function (x) {
    var k = x.chuong + '\u0001' + x.bai;
    if (!tree[k]) { tree[k] = { chuong: x.chuong, bai: x.bai, dem: { TN: 0, DS: 0, TL: 0 } }; order.push(k); }
    tree[k].dem[x.loai]++;
  });
  var mine = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id);
  var scores = mine.map(function (r) { return num_(r.diem); });
  var cay = order.map(function (k) { return tree[k]; }).sort(function (a, b) {
    return (topicNo_(a.chuong) - topicNo_(b.chuong)) || sortVi_(a.chuong, b.chuong) || (topicNo_(a.bai) - topicNo_(b.bai)) || sortVi_(a.bai, b.bai);
  });
  var sua = null;
  if (notebookOn_()) { try { sua = nbSuaCau_(st); } catch (e) { sua = null; } } // Pha 20 (B1); tắt Sổ tay thì giao diện dùng soCauSai
  return {
    cay: cay,
    soCauSai: wrongList_(st).length,
    suaCau: sua,
    nhanh: quickConf_(),
    soBai: mine.length,
    diemTB: scores.length ? round2_(avg_(scores)) : null,
    gioiHan: { min: PRACTICE_MIN_Q, max: PRACTICE_MAX_Q, phutMin: PRACTICE_MIN_MIN, phutMax: PRACTICE_MAX_MIN }
  };
}

function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/** Chọn ngẫu nhiên want câu mỗi loại, ưu tiên câu chưa làm. */
function pickPractice_(rows, want, done, taken) {
  var out = { TN: [], DS: [], TL: [] };
  ['TN', 'DS', 'TL'].forEach(function (t) {
    var c = shuffle_(rows.filter(function (x) { return x.loai === t && !taken[x.maKho]; }))
      .map(function (x, i) { return { x: x, d: +done[x.maKho] || 0, i: i }; }) // 2: câu của đề thi thử tuần em chưa làm (Pha 18, soát G-12)
      .sort(function (a, b) { return (a.d - b.d) || (a.i - b.i); });
    c.slice(0, Math.max(0, want[t] || 0)).forEach(function (o) { out[t].push(o.x.maKho); taken[o.x.maKho] = 1; });
  });
  return out;
}

function apiPracticeStart_(req) {
  var st = requireStudent_(req);
  requirePracticeOn_();
  var kieu = str_(req.kieu).toUpperCase();
  if (!PRACTICE_KIEU[kieu] || kieu === 'PHONG' || kieu === 'THI_THU') throw new Error('Kiểu luyện tập không hợp lệ.');
  var goal = parseGoal_(req.mucTieu);
  if (kieu === 'KHAC_PHUC') return nbFixStart_(st, req, goal); // Pha 7c: đề khắc phục từ sổ tay
  var notes = [], qids = [], tieuDe = '', phut;
  if (kieu === 'CAU_SAI') {
    qids = wrongList_(st).map(function (x) { return x.qid; });
    if (!qids.length) throw new Error('Em chưa có câu sai nào để luyện lại.');
    tieuDe = 'Luyện câu đã sai';
    phut = req.phut ? Math.floor(num_(req.phut)) : Math.max(10, qids.length * 2);
  } else {
    var cand = practiceCandidates_(st);
    var chuong = arr_(req.chuong), bai = arr_(req.bai), want = {};
    if (kieu === 'NHANH') {
      if (bai.length !== 1) throw new Error('Hãy chọn một bài để làm đề nhanh.');
      var conf = quickConf_();
      want = { TN: conf.TN, DS: conf.DS, TL: conf.TL };
      phut = conf.phut;
      chuong = [];
    } else {
      var so = req.so || {};
      ['TN', 'DS', 'TL'].forEach(function (t) { want[t] = Math.max(0, Math.min(PRACTICE_MAX_Q, Math.floor(num_(so[t])))); });
      var tong = want.TN + want.DS + want.TL;
      if (tong < PRACTICE_MIN_Q || tong > PRACTICE_MAX_Q) throw new Error('Tổng số câu phải từ ' + PRACTICE_MIN_Q + ' đến ' + PRACTICE_MAX_Q + '.');
      phut = Math.floor(num_(req.phut)) || 45;
    }
    // N-1: gửi cả chương và bài thì lấy giao (bài thuộc chương đó)
    var scope = cand.filter(function (x) {
      return (!chuong.length || chuong.indexOf(x.chuong) >= 0) && (!bai.length || bai.indexOf(x.bai) >= 0);
    });
    var daLamLT = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id), done = practiceDone_(daLamLT);
    nrCauGiu_(st, daLamLT).forEach(function (m) { done[m] = 2; }); // Pha 18: để cuối, chỉ lấy khi hết câu khác
    var taken = {};
    var got = pickPractice_(scope, want, done, taken);
    if (kieu === 'NHANH') {
      // bài thiếu câu: lấy thêm cùng chương và báo cho học sinh
      var ch = (cand.filter(function (x) { return x.bai === bai[0]; })[0] || {}).chuong;
      var lack = {};
      ['TN', 'DS', 'TL'].forEach(function (t) { lack[t] = Math.max(0, want[t] - got[t].length); });
      var more = ch != null && (lack.TN || lack.DS || lack.TL) ? pickPractice_(cand.filter(function (x) { return x.chuong === ch; }), lack, done, taken) : { TN: [], DS: [], TL: [] };
      ['TN', 'DS', 'TL'].forEach(function (t) {
        if (!lack[t]) return;
        var n0 = got[t].length;
        got[t] = got[t].concat(more[t]);
        if (!got[t].length) { notes.push('Chương này chưa có câu ' + PART_NAME_[t] + '.'); return; }
        var msg = 'Bài này mới có ' + n0 + ' câu ' + PART_NAME_[t];
        if (more[t].length) msg += '; lấy thêm ' + more[t].length + ' câu cùng chương';
        if (got[t].length < want[t]) msg += (more[t].length ? '; cả chương' : ', cả chương cũng') + ' chỉ có ' + got[t].length + ' câu (cần ' + want[t] + ')';
        notes.push(msg + '.');
      });
      tieuDe = 'Đề nhanh — ' + bai[0];
    } else {
      ['TN', 'DS', 'TL'].forEach(function (t) {
        if (got[t].length < want[t]) notes.push('Phần đã chọn mới có ' + got[t].length + ' câu ' + PART_NAME_[t] + ' (cần ' + want[t] + ').');
      });
      tieuDe = 'Tự tạo đề — ' + (bai.length === 1 ? bai[0] : chuong.length === 1 && !bai.length ? chuong[0] : 'nhiều bài');
    }
    qids = got.TN.concat(got.DS, got.TL);
    if (!qids.length) throw new Error('Phần này chưa có câu luyện tập. Em chọn bài khác nhé.');
  }
  return practiceIssue_(st, kieu, qids, null, phut, tieuDe, notes, goal, kieu === 'NHANH' ? { nb: bai[0] } : null); // Pha 18: nb = bài của đề nhanh (nhiệm vụ Ôn bài hôm nay)
}

/**
 * Phát đề luyện tập: lọc câu còn dùng được, xếp theo phần, ký token 'p'. goc (Pha 7c): mảng song song với qids —
 * khóa câu sai gốc mà mỗi câu nhằm khắc phục; nằm trong token đã ký nên học sinh không sửa được.
 */
function practiceIssue_(st, kieu, qids, goc, phut, tieuDe, notes, goal, them) {
  phut = Math.max(PRACTICE_MIN_MIN, Math.min(PRACTICE_MAX_MIN, phut || 10));
  var gocOf = {};
  if (goc) qids.forEach(function (id, i) { gocOf[id] = goc[i] || ''; });
  var map = practiceQuestions_(qids);
  var blocked = blockedBankIds_();
  var list = qids.filter(function (id) { var q = map[id]; return q && !(q.maKho && blocked[q.maKho]) && (id.indexOf('#') > 0 || q.bat); })
    .map(function (id, i) { return { id: id, q: map[id], i: i }; })
    .sort(function (a, b) { return (a.q.phan - b.q.phan) || (a.i - b.i); });
  if (!list.length) throw new Error('Phần này chưa có câu luyện tập. Em chọn bài khác nhé.');
  if (list.length < qids.length) notes.push('Có ' + (qids.length - list.length) + ' câu vừa bị gỡ nên đề ít câu hơn.');
  var dur = phut * 60, now = Date.now();
  var tok = {
    t: 'p', pid: Utilities.getUuid(), sid: st.id, kieu: kieu, qids: list.map(function (x) { return x.id; }),
    st: now, dur: dur, exp: now + (dur + 6 * 3600) * 1000, goal: goal, td: tieuDe
  };
  if (goc) tok.goc = list.map(function (x) { return gocOf[x.id] || ''; });
  if (them) Object.keys(them).forEach(function (k) { tok[k] = them[k]; }); // Pha 16: ph = mã phòng, het = hạn nộp
  return {
    attemptToken: signToken_(tok), startedAt: now, durationSec: dur, serverNow: now, mucTieu: goal, kieu: kieu, thongBao: notes,
    exam: { id: '__luyen', tieuDe: tieuDe },
    questions: list.map(function (x, i) {
      var q = x.q;
      return { stt: i + 1, phan: q.phan, loai: q.loai, noiDung: q.noiDung, hinhAnh: q.hinhAnh, A: q.A, B: q.B, C: q.C, D: q.D, diem: q.diem };
    })
  };
}

/**
 * Mã bài thi (KetQua): "KQ" + yyMMddHHmmss + 8 ký tự hex ngẫu nhiên (N-1, Pha 6). Mã cũ "KQ" + 15 chữ số vẫn đọc được
 * (mã chỉ là chuỗi). Trùng mã khi nhiều bài nộp cùng giây: kiểm lại trong khóa (resultIdTaken_).
 */
function newResultId_(now) {
  return 'KQ' + Utilities.formatDate(new Date(now), TZ, 'yyMMddHHmmss') + Utilities.getUuid().replace(/[^0-9a-f]/gi, '').slice(0, 8).toUpperCase();
}

/** Mã bài luyện tập: cố định theo lượt (token) → nộp lại cùng token không ghi thêm hàng. 16 hex của mã lượt (N-1). */
function practiceResultId_(p) {
  return 'LT' + Utilities.formatDate(new Date(p.st), TZ, 'yyMMddHHmmss') + String(p.pid).replace(/[^0-9a-f]/gi, '').slice(0, 16).toUpperCase();
}

/**
 * Mã bài `id` đã có trong trang `name`? Đọc thẳng cột "Mã bài" (và "Mã HS" khi có `sid`) của Sheet, không qua đệm.
 * Gọi trong khóa.
 */
function resultIdTaken_(name, id, sid) {
  delete MEMO_['__si_' + name];
  var info = sheetInfo_(name);
  if (!info || !info.col.id || info.lastRow < 2) return false;
  var ids = info.sh.getRange(2, info.col.id, info.lastRow - 1, 1).getValues();
  return ids.some(function (r, i) {
    if (str_(r[0]) !== id) return false;
    // chỉ hàng trùng mã mới đọc thêm ô "Mã HS" (không đọc cả cột)
    return !sid || !info.col.studentId || str_(info.sh.getRange(i + 2, info.col.studentId, 1, 1).getValues()[0][0]) === sid;
  });
}

/** Bài luyện mã `id` của học sinh `sid` đã ghi chưa (nộp hai lần cùng lúc → chỉ một hàng). */
function practiceResultExists_(id, sid) { return resultIdTaken_('KetQuaLuyenTap', id, sid); }

function practiceSubmit_(st, p, req) {
  if (p.kieu !== 'PHONG') requirePracticeOn_(); // Pha 16: đề chung của nhóm theo công tắc phòng học
  if (p.sid !== st.id || !p.pid || !Array.isArray(p.qids) || !p.qids.length) throw new Error('Lượt làm bài không hợp lệ hoặc đã quá hạn.');
  var id = practiceResultId_(p);
  var cache = CacheService.getScriptCache();
  var doneKey = 'patt_' + p.pid;
  var view = function () {
    // R-5: tìm theo mã bài VÀ mã học sinh
    Object.keys(MEMO_).forEach(function (k) { if (k.indexOf('__rw_KetQuaLuyenTap') === 0 || k === '__si_KetQuaLuyenTap') delete MEMO_[k]; });
    var r = rowsWhere_('KetQuaLuyenTap', 'id', id).filter(function (x) { return x.studentId === st.id; })[0];
    if (!r) throw new Error('Lượt làm bài không hợp lệ hoặc đã quá hạn.');
    return nrGanKetQua_(buildPracticeView_(r, 'student'), r);
  };
  if (cache.get(doneKey)) return view();
  var map = practiceQuestions_(p.qids);
  var qs = [];
  var boTT = {}; // Pha 18 (soát G-10): câu thầy bỏ sau khi em bắt đầu thì không chấm
  if (p.tt) { try { nrTTRows_().forEach(function (r) { if (r.id === str_(p.tt)) r.boCau.forEach(function (m) { boTT[m] = 1; }); }); } catch (eBo) { boTT = {}; } }
  p.qids.forEach(function (qid, i) { if (map[qid] && !boTT[qid]) qs.push(Object.assign({}, map[qid], { stt: i + 1, _qid: qid, _goc: Array.isArray(p.goc) ? str_(p.goc[i]) : '' })); });
  if (!qs.length) throw new Error('Các câu của bài luyện này không còn trong ngân hàng.');
  var graded = gradeExam_(qs, req.answers || {});
  var now = Date.now();
  var usedSec = Math.max(0, Math.round((now - p.st) / 1000));
  var late = usedSec > p.dur + GRACE_SECONDS;
  var roiTT = p.tt ? leaveInfo_(req.roiTrang, usedSec).n : 0; // Pha 18 (soát G-8): đề thi thử đếm rời trang như đề thi, ghi vào Ghi chú
  var mine = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id);
  if (mine.some(function (r) { return r.id === id; })) return view();
  var prevAll = mine.filter(function (r) { return !nrChuaTinh_(r); }).map(function (r) { return num_(r.diem); });
  var goal = p.goal == null ? null : num_(p.goal);
  var fb = buildFeedback_(qs, graded, { usedSec: usedSec, limitSec: p.dur, prevAll: prevAll, goal: goal });
  var result = {
    id: id, nopLuc: fmtDateTime_(new Date(now)), hoTen: st.hoTen, lop: st.lop, tieuDe: p.td || PRACTICE_KIEU[p.kieu] || 'Luyện tập',
    diem: graded.max ? round2_(graded.score / graded.max * 10) : 0, mucTieu: goal == null ? '' : goal,
    diemGoc: graded.score, diemToiDa: graded.max, soCauDung: graded.correctCount, tongCau: qs.length,
    thoiGianLam: fmtDuration_(usedSec), nhanXet: fb.text, studentId: st.id, examId: p.ph ? str_(p.ph) : p.tt ? str_(p.tt) : 'LUYEN_TAP', // Pha 18: đề thi thử
    batDauLuc: fmtDateTime_(new Date(p.st)), thoiGianGiay: usedSec, ghiChu: [late ? 'Nộp muộn ' + fmtDuration_(usedSec - p.dur) : '', roiTT ? 'Rời trang ' + roiTT + ' lần' : '', p.tt && xpSerious_(graded.items, usedSec, p.dur) ? NR_CHUA_TINH : ''].filter(String).join('; '),
    kieu: p.kieu,
    chiTiet: JSON.stringify(graded.items.map(function (g, i) {
      var q = qs[i];
      var it = { s: g.stt, l: g.loai, a: g.answer, sc: g.score, m: g.max, c: g.correct ? 1 : 0, n: g.nCorrect, cd: g.chuDe, md: g.mucDo, p: g.phan, q: q._qid, h: contentHash_(q) };
      if (q.maKho) it.k = q.maKho;
      var tt = answerTime_(req.times, g.stt, usedSec);
      if (tt != null) it.t = tt;
      if (q._goc) it.goc = q._goc; // Pha 7c: câu khắc phục cho câu sai gốc này
      return it;
    }))
  };
  var truoc = p.kieu === 'KHAC_PHUC' && notebookOn_() ? nbColors_(st) : null;
  var wrote = withLock_(function () {
    if (practiceResultExists_(id, st.id)) return false; // nộp hai lần cùng lúc: chỉ một hàng
    if (p.ph && phDaNop_(str_(p.ph), st.id, true)) throw new Error('Em đã nộp đề chung này rồi. Mỗi bạn làm một lượt.'); // Pha 16
    if (p.tt) { // Pha 18 (soát G-9): hai lượt nộp cùng lúc chỉ một lượt là lượt đầu → đọc lại bài cũ trong khóa
      Object.keys(MEMO_).forEach(function (k) { if (k.indexOf('__rw_KetQuaLuyenTap') === 0 || k === '__si_KetQuaLuyenTap' || k === 'KetQuaLuyenTap') delete MEMO_[k]; });
      mine = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id);
    }
    appendRows_('KetQuaLuyenTap', [result]);
    return true;
  });
  cache.put(doneKey, id, 21600);
  if (wrote) nbVer_(st.id, true);
  if (!wrote) return view();
  var out = buildPracticeView_(result, 'student'); // không đọc lại trang (R-3)
  if (truoc) {
    // Pha 7c: câu gốc nào vừa đổi màu (đỏ → vàng → xanh, hoặc về đỏ)
    Object.keys(MEMO_).forEach(function (k) { if (k.indexOf('__rw_KetQuaLuyenTap') === 0 || k === '__si_KetQuaLuyenTap' || k === '__nb_' + st.id) delete MEMO_[k]; });
    var gocs = {};
    qs.forEach(function (q) { if (q._goc) gocs[q._goc] = 1; });
    out.khacPhuc = nbCompute_(st).items.filter(function (x) { return gocs[x.key] && truoc[x.key] !== x.mau; }).map(function (x) {
      return { key: x.key, tieuDe: x.nguon.tieuDe, stt: x.nguon.stt, luyenTap: !!x.nguon.luyenTap, truoc: truoc[x.key] || '', sau: x.mau };
    });
  }
  if (p.tt) { try { out.thiThu = nrKetQua_(st, p, qs, graded, result, mine); } catch (eTt) { try { console.error('nrKetQua_: ' + (eTt && eTt.message || eTt)); } catch (x) { /* bỏ qua */ } } } // Pha 18
  var xp = xpView_(xpForPractice_(st, p, graded, result, out, now, qs)); // Pha 10
  if (xp) out.xp = xp;
  if (p.ph) { try { out.phong = phSauNop_(st, str_(p.ph), now); } catch (ePh) { try { console.error('phSauNop_: ' + (ePh && ePh.message || ePh)); } catch (x) { /* bỏ qua */ } } } // Pha 16
  return out;
}

/**
 * Kết quả bài luyện kèm lời giải; lấy câu theo q, câu không còn thì "Câu đã bị gỡ khỏi ngân hàng".
 * R-2: câu đang bị chặn TẠI THỜI ĐIỂM XEM (nằm trong đề chưa đóng / chưa công bố lời giải) thì học sinh chỉ thấy
 * đề bài và câu trả lời của mình, không có đáp án + lời giải. Điểm vẫn chấm bình thường.
 */
var PRACTICE_HIDDEN_NOTE = 'Câu này đang nằm trong một đề thi chưa kết thúc. Đáp án và lời giải sẽ hiện khi đề thi đó kết thúc.';
function buildPracticeView_(r, role) {
  var details = parseJson_(r.chiTiet, []);
  var map = practiceQuestions_(details.map(function (d) { return d.q; }).filter(Boolean));
  var exams = {};
  var now = Date.now();
  var blocked = role === 'teacher' ? {} : blockedBankIds_();
  var giu = role !== 'teacher' && nrGiuLoiGiai_(r); // Pha 18
  var goal = null;
  if (!giu && r.mucTieu !== '' && r.mucTieu != null) {
    var g = num_(r.mucTieu), d10 = num_(r.diem);
    goal = { mucTieu: g, dat: d10 >= g - 1e-9, chenh: round2_(d10 - g), lanTruoc: null, lamLai: false, goiY: [] };
  }
  var view = Object.assign(resultSummary_(r), {
    nhanXet: r.nhanXet, feedback: feedbackFromText_(r.nhanXet), ghiChu: r.ghiChu, reveal: true, revealNote: '',
    breakdown: breakdown_(details), goal: goal, luyenTap: true, kieu: r.kieu,
    items: details.map(function (d) {
      var it = { stt: d.s, loai: d.l, phan: d.p, chuDe: d.cd, mucDo: d.md, answer: d.a, score: d.sc, max: d.m, nCorrect: d.n, correct: !!d.c };
      var q = d.q ? map[d.q] : null;
      var hide = false;
      if (q && d.q.indexOf('#') > 0) {
        // câu lấy từ đề thi: câu đã bị sửa → coi như gỡ; đề chưa đóng / không công bố lời giải → ẩn lời giải
        var eid = d.q.slice(0, d.q.lastIndexOf('#'));
        var e = exams[eid] !== undefined ? exams[eid] : (exams[eid] = findExam_(eid));
        if (!e || (d.h && contentHash_(q) !== d.h)) q = null;
        else if (role !== 'teacher' && examLocked_(e, now)) hide = true;
      }
      var k = (q && q.maKho) || d.k;
      if (q && k && blocked[k]) hide = true;
      if (q && giu) hide = true;
      if (q) {
        it.noiDung = q.noiDung; it.hinhAnh = q.hinhAnh; it.A = q.A; it.B = q.B; it.C = q.C; it.D = q.D;
        if (hide) { it.an = true; it.anNote = giu ? 'Bài này chưa tính vì làm chưa đủ. Đáp án và lời giải hiện khi em làm lại đề này, hoặc khi sang tuần mới.' : PRACTICE_HIDDEN_NOTE; }
        else { it.dapAn = q.dapAn; it.loiGiai = q.loiGiai; }
      } else {
        it.go = true;
        it.noiDung = 'Câu đã bị gỡ khỏi ngân hàng.';
      }
      return it;
    })
  });
  if (giu) { // Pha 18, KT-1: không lộ câu đúng / sai, điểm, thống kê
    nrGiauDiem_(view, true);
    view.nhanXet = ''; view.feedback = []; view.breakdown = { byTopic: [], byLevel: [], byType: [] };
    view.items.forEach(function (it) { delete it.score; delete it.correct; delete it.nCorrect; });
  }
  return view;
}

/* ---------- API giáo viên ---------- */

/**
 * Đưa câu kho vào pool: {maKho[]} hoặc {filter} (như adminBankList), mode "them" | "thay", cursor (chép hình theo lô).
 * Chỉ câu có đáp án, không Phần IV. Chạy lại không nhân đôi; "thay" chỉ đặt Bật=KHONG cho câu không còn chọn (không xóa hàng).
 */
function apiAdminPracticeSync_(req) {
  requireTeacher_(req);
  var t0 = nowMs_();
  var mode = req.mode === 'thay' ? 'thay' : 'them';
  var b = bankIndex_();
  var byCode = {};
  b.rows.forEach(function (x) { if (!byCode[x.maKho]) byCode[x.maKho] = x; });
  var rows, khongCo = 0;
  if (req.maKho != null) {
    var codes = arr_(req.maKho).filter(function (k, i, a) { return a.indexOf(k) === i; });
    rows = codes.map(function (c) { if (!byCode[c]) khongCo++; return byCode[c]; }).filter(Boolean);
  } else {
    rows = bankFilter_(b.rows, req.filter, true);
  }
  var boQua = { khongDapAn: 0, tuLuan: 0, khac: 0, khongCo: khongCo };
  var usable = [], lopOf = {};
  rows.forEach(function (x) {
    if (!x.loi) { usable.push(x.maKho); lopOf[x.maKho] = x.lop; }
    else if (x.loi === 'tuLuan') boQua.tuLuan++;
    else if (x.loi === 'khongDapAn' || x.loi === 'dapAnSai') boQua.khongDapAn++;
    else boQua.khac++;
  });
  if (!usable.length) throw new Error('Không có câu dùng được (cần có đáp án hợp lệ, không phải Phần IV).');
  if (usable.length > POOL_MAX) throw new Error('Mỗi lần đưa tối đa ' + POOL_MAX + ' câu vào pool luyện tập.');
  var f = bankFetch_(usable, req.cursor, t0);
  if (f.tiepTuc != null) return { tiepTuc: f.tiepTuc, tienDo: f.tienDo, canhBao: f.canhBao };
  var qs = f.picked.map(function (p) { return Object.assign({}, p.q, { lop: lopOf[p.q.maKho] || '' }); });
  if (!qs.length) throw new Error('Không đọc được câu nào từ kho.');
  var res = withLock_(function () { return poolWrite_(qs, mode); });
  var blocked = blockedBankIds_();
  res.dangThi = qs.map(function (q) { return q.maKho; }).filter(function (k) { return blocked[k]; });
  res.boQua = boQua;
  res.canhBao = f.canhBao;
  res.thieuHinh = f.thieuHinh;
  res.tienDo = f.tienDo;
  return res;
}

/* ---------- Pha 21: để dành câu cho đề kiểm tra ---------- */

var DE_DANH_MUC = [0, 20, 30, 40, 50];   // các mức (%) ở hộp Đưa câu vào luyện tập
var DE_DANH_MAX = 50;

/**
 * Hàm (câu của chỉ mục kho) → học sinh có thể đã gặp câu này khi tự ôn hay chưa: đang bật ở luyện tập, đã tắt nhưng
 * từng có em luyện, hoặc giống hệt (chữ + đáp án, không hình) một câu như vậy.
 */
function daGap_(b) {
  if (MEMO_.__gap && MEMO_.__gap.b === b) return MEMO_.__gap.f;
  var byMa = poolIndex_().byMa, bat = {}, tat = {}; // khóa câu → có bản đang bật / các mã đã tắt
  b.rows.forEach(function (x) {
    var p = byMa[x.maKho], k = p ? kyCau_(x) : '';
    if (!k) return;
    if (p.bat) bat[k] = 1; else (tat[k] = tat[k] || []).push(x.maKho);
  });
  var f = function (x) {
    if (maGap_(x.maKho)) return true;
    var k = kyCau_(x);
    return !!k && (!!bat[k] || (tat[k] || []).some(maGap_));
  };
  MEMO_.__gap = { b: b, f: f };
  return f;
}

/** Mã câu này đang bật ở luyện tập, hoặc đã tắt nhưng từng có em luyện. Lượt luyện chỉ đọc khi gặp câu đã tắt, một lần mỗi lượt gọi. */
function maGap_(ma) {
  var p = poolIndex_().byMa[ma];
  if (!p || p.bat) return !!p;
  if (!MEMO_.__luotLuyen) MEMO_.__luotLuyen = practiceUsage_();
  return !!MEMO_.__luotLuyen[ma];
}

/** Hàm (câu của chỉ mục kho) → dùng được, có mã, và là hàng đầu tiên của mã đó (đúng hàng mà Tạo đề, Đưa vào luyện tập sẽ đọc). */
function hangDau_(b) {
  var dau = {};
  b.rows.forEach(function (x) { if (!dau[x.maKho]) dau[x.maKho] = x; });
  return function (x) { return !x.loi && !!x.maKho && dau[x.maKho] === x; };
}

/** Khóa nhận ra hai câu giống hệt nhau; câu có hình hoặc bị loại → '' (không so). */
function kyCau_(x) { return x.loi || x.coHinh || !x.ky ? '' : x.loai + x.ky; }

/** Mã các câu (trong `codes`) học sinh có thể đã gặp ở luyện tập. Có chỉ mục kho b thì nhận ra cả câu giống hệt. */
function daLuyen_(codes, b) {
  var want = toSet_(codes.map(str_).filter(String));
  if (!Object.keys(want).length) return [];
  if (!b) return Object.keys(want).filter(maGap_);
  var gap = daGap_(b);
  return b.rows.filter(function (x) { return want[x.maKho] && gap(x); }).map(function (x) { return x.maKho; });
}

function demLoai_(rows, f) {
  var n = { TN: 0, DS: 0, TL: 0 };
  rows.forEach(function (x) { if (f(x)) n[x.loai]++; });
  return n;
}

/** Số thứ tự ổn định của một mã câu (FNV-1a) — chia câu không ngẫu nhiên nên số xem trước khớp số đưa thật. */
function bamMa_(s) {
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

/**
 * Tính trước việc đưa mọi câu của bộ lọc vào luyện tập (CHỈ ĐỌC; ghi vẫn qua adminPracticeSync).
 * {filter} → bang: { <mức %>: { dua:{TN,DS,TL}, deDanh:{…}, thieu:[{lop,chuong,bai,phan,can,con}] } }, boQua, dangBat, toiDa.
 * {filter, tiLe} → thêm ma: [mã câu cần đưa] của mức đó.
 * Số cần để dành tính trên MỌI câu dùng được của bài + phần (không chỉ câu của bộ lọc, không chỉ câu còn lại), nên lọc hẹp
 * hay bấm lại nhiều lần không ăn dần vào phần để dành.
 */
function apiAdminPracticePlan_(req) {
  requireTeacher_(req);
  var coTiLe = req.tiLe != null && req.tiLe !== '';
  var tiLe = Number(req.tiLe);
  if (coTiLe && !(tiLe >= 0 && tiLe <= DE_DANH_MAX)) throw new Error('Phần trăm để dành phải từ 0 đến ' + DE_DANH_MAX + '.');
  var b = bankIndex_(), pool = poolIndex_(), blocked = blockedBankIds_(), used = bankUsage_(), gap = daGap_(b);
  var rows = b.rows.filter(hangDau_(b));
  var trong = {}; // câu của bộ lọc
  bankFilter_(rows, Object.assign({}, req.filter, { luyenTap: '' })).forEach(function (x) { trong[x.maKho] = 1; });
  // câu giống hệt câu trong đề chưa đóng thì cũng để yên; giống hệt câu đã ra trong đề đã đóng thì cũng không còn là câu mới
  var kyThi = {}, kyLo = {};
  rows.forEach(function (x) { if (kyCau_(x)) { if (blocked[x.maKho]) kyThi[kyCau_(x)] = 1; else if (used[x.maKho]) kyLo[kyCau_(x)] = 1; } });
  // Chia nhóm theo bài + phần trên CẢ kho, luôn theo thứ tự hàng kho: câu giống hệt nằm ở hai chương vẫn đi cùng một phía dù thầy lọc từng chương.
  var nhom = {}, thuTu = [], boQua = { daCo: 0, daTat: 0, trongDe: 0 };
  rows.forEach(function (x) {
    var k = [x.lop, x.chuong, x.bai, x.loai].join('\u0001'), g = nhom[k], ky = kyCau_(x);
    if (!g) { g = nhom[k] = { lop: x.lop, chuong: x.chuong, bai: x.bai, phan: x.phan, n: 0, muc: {}, tatGiu: 0, mucTat: {}, kyTat: [], dung: false, moi: [], cu: [] }; thuTu.push(g); }
    g.n++;
    g.muc[x.mucDo] = (g.muc[x.mucDo] || 0) + 1;
    var t = trong[x.maKho], p = pool.byMa[x.maKho];
    if (t) g.dung = true;
    if (p && p.bat) { if (t) boQua.daCo++; return; }
    var lo = !!used[x.maKho] || !!kyLo[ky] || gap(x); // học sinh có thể đã gặp
    if (p) { // thầy đã tắt: để yên; chưa em nào gặp thì tính là để dành
      if (t) boQua.daTat++;
      if (!lo) { g.tatGiu++; g.mucTat[x.mucDo] = (g.mucTat[x.mucDo] || 0) + 1; if (ky) g.kyTat.push(ky); }
      return;
    }
    if (blocked[x.maKho] || kyThi[ky]) { if (t) boQua.trongDe++; return; }
    (lo ? g.cu : g.moi).push({ x: x, ky: ky, bam: bamMa_(x.maKho) });
  });
  var ban = {}; // khóa câu → mọi câu mới giống hệt nhau trên cả kho, kèm nhóm
  thuTu.forEach(function (g) {
    g.moi.sort(function (p, q) { return p.bam - q.bam || (p.x.maKho < q.x.maKho ? -1 : 1); });
    g.theo = {};
    g.moi.forEach(function (c) {
      if (!c.ky) return;
      (g.theo[c.ky] = g.theo[c.ky] || []).push(c);
      (ban[c.ky] = ban[c.ky] || []).push({ g: g, c: c });
    });
  });
  var tinh = function (pt) {
    var o = { dua: { TN: 0, DS: 0, TL: 0 }, deDanh: { TN: 0, DS: 0, TL: 0 }, thieu: [] }, phia = {}, lo = {}, dua = {};
    // hai câu giống hệt đi cùng một phía: theo câu thầy đang giữ (tắt), nhưng câu đã lộ thì bản giống nó cũng coi như đã lộ
    if (pt) thuTu.forEach(function (g) { g.kyTat.forEach(function (k) { phia[k] = true; }); });
    thuTu.forEach(function (g) { g.cu.forEach(function (c) { if (c.ky) { phia[c.ky] = false; lo[c.ky] = 1; } }); });
    thuTu.forEach(function (g) { g.can = Math.round(g.n * pt / 100); g.r = deDanhChon_(g, g.can, phia); });
    // bài còn hụt vì bài xếp trước đã quyết đưa bản giống hệt vào luyện tập: giữ lại cả hai bản
    thuTu.forEach(function (g) {
      g.moi.forEach(function (c) {
        if (g.tatGiu + g.r.so >= g.can || !c.ky || lo[c.ky] || g.r.giu[c.x.maKho]) return;
        ban[c.ky].forEach(function (k) { k.g.r.giu[k.c.x.maKho] = 1; k.g.r.so++; });
      });
    });
    thuTu.forEach(function (g) {
      var can = g.can, r = g.r, con = g.tatGiu + r.so;
      if (g.dung && con < can) o.thieu.push({ lop: g.lop, chuong: g.chuong, bai: g.bai, phan: g.phan, can: can, con: con });
      g.moi.concat(g.cu).forEach(function (c) {
        var x = c.x;
        if (!trong[x.maKho]) return;
        if (r.giu[x.maKho]) o.deDanh[x.loai]++; else { o.dua[x.loai]++; dua[x.maKho] = 1; }
      });
    });
    return { o: o, dua: dua };
  };
  var out = { bang: {}, boQua: boQua, dangBat: pool.rows.filter(function (x) { return x.bat; }).length, toiDa: POOL_MAX };
  if (!coTiLe) { DE_DANH_MUC.forEach(function (pt) { out.bang[pt] = tinh(pt).o; }); return out; }
  var r = tinh(tiLe);
  out.bang[tiLe] = r.o;
  out.ma = rows.filter(function (x) { return r.dua[x.maKho]; }).map(function (x) { return x.maKho; }); // theo thứ tự hàng kho: đọc ít khối
  return out;
}

/**
 * Chọn câu để dành trong g.moi (câu mới của một bài + phần, đã xếp theo mã băm) sao cho cộng với câu thầy đã tắt đủ `can` câu.
 * Chia `can` cho từng mức độ theo số câu của mức đó trong CẢ bài (g.muc), rồi lấy lần lượt; mức nào thiếu thì lấy bù ở mức khác.
 * Vì chia theo cả bài nên lọc riêng từng mức độ rồi bấm lại vẫn giữ đúng các câu ấy.
 * phia: khóa câu giống hệt → true (để dành) / false (đưa vào), dùng chung giữa các nhóm để hai câu giống hệt đi cùng một phía.
 */
function deDanhChon_(g, can, phia) {
  var giu = {}, so = 0, con = can - g.tatGiu, chia = chiaTheo_(can, g.muc);
  var lay = function (c) {
    if (giu[c.x.maKho]) return;
    giu[c.x.maKho] = 1; so++; con--; chia[c.x.mucDo]--;
    if (c.ky) phia[c.ky] = true;
  };
  Object.keys(g.mucTat).forEach(function (m) { chia[m] -= g.mucTat[m]; });
  g.moi.forEach(function (c) { if (phia[c.ky] === true) lay(c); });
  [true, false].forEach(function (theoMuc) {
    g.moi.forEach(function (c) {
      if (con <= 0 || giu[c.x.maKho] || (theoMuc && chia[c.x.mucDo] <= 0) || phia[c.ky] === false) return;
      if (c.ky) g.theo[c.ky].forEach(lay); else lay(c);
    });
  });
  g.moi.forEach(function (c) { if (c.ky && !giu[c.x.maKho]) phia[c.ky] = false; });
  return { giu: giu, so: so };
}

/** Chia n phần cho các khóa theo tỉ lệ w[khóa], tổng đúng bằng n (phần dư cho khóa có số lẻ lớn nhất). */
function chiaTheo_(n, w) {
  var ks = Object.keys(w).sort(), tong = ks.reduce(function (s, k) { return s + w[k]; }, 0), out = {}, du = n;
  ks.forEach(function (k) { out[k] = tong ? Math.floor(n * w[k] / tong) : 0; du -= out[k]; });
  ks.slice().sort(function (a, b) { return (n * w[b] / tong - out[b]) - (n * w[a] / tong - out[a]) || (a < b ? -1 : 1); })
    .forEach(function (k) { if (du > 0) { out[k]++; du--; } });
  return out;
}

/** Ghi pool trong khóa: đọc thẳng Sheet, sửa hàng có sẵn theo mã, thêm hàng mới ở cuối; không xóa hàng. */
function poolWrite_(qs, mode) {
  var sh = sheet_('LuyenTap'); // tự tạo nếu Sheet cũ chưa có
  var header = headerOf_(sh);
  var n = header.length;
  var lastRow = sh.getLastRow();
  var values = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, n).getValues() : [];
  var ci = function (k) { return header.indexOf(labelOf_('LuyenTap', k)); };
  var cMa = ci('maKho'), cBat = ci('bat'), cCap = ci('capNhat');
  var at = {};
  values.forEach(function (row, i) { var m = str_(cell_(row[cMa])); if (m && !(m in at)) at[m] = i; });
  var now = nowIso_();
  var changed = {}, add = [], want = {};
  var them = 0, capNhat = 0, tat = 0;
  var same = function (a, b) { return String(cell_(a) == null ? '' : cell_(a)) === String(b == null ? '' : b).replace(/^'/, ''); };
  qs.forEach(function (q) {
    if (want[q.maKho]) return;
    want[q.maKho] = 1;
    var obj = {
      maKho: q.maKho, lop: q.lop, chuong: q.chuong, bai: q.bai, loai: q.loai, phan: q.phan, mucDo: q.mucDo,
      noiDung: q.noiDung, hinhAnh: q.hinhAnh, A: q.A, B: q.B, C: q.C, D: q.D, dapAn: q.dapAn, saiSo: q.saiSo,
      loiGiai: q.loiGiai, bat: 'CO', capNhat: now
    };
    if (q.maKho in at) {
      var i = at[q.maKho];
      var next = rowFromObj_('LuyenTap', header, obj, values[i]);
      var diff = next.some(function (v, j) { return j !== cCap && !same(values[i][j], v); });
      if (diff) { values[i] = next; changed[i] = 1; capNhat++; }
    } else {
      add.push(rowFromObj_('LuyenTap', header, obj));
      them++;
    }
  });
  if (mode === 'thay') {
    values.forEach(function (row, i) {
      var m = str_(cell_(row[cMa]));
      if (m && !want[m] && yes_(row[cBat])) { row[cBat] = 'KHONG'; row[cCap] = now; changed[i] = 1; tat++; }
    });
  }
  // R-6: giới hạn cho TỔNG pool đang bật sau lần ghi này
  var active = add.length + values.filter(function (row) { return yes_(row[cBat]); }).length;
  if (active > POOL_MAX) throw new Error('Pool luyện tập tối đa ' + POOL_MAX + ' câu đang bật; sau lần này sẽ có ' + active + ' câu. Hãy tắt bớt câu ở tab Pool luyện tập hoặc dùng "Thay pool bằng giỏ". Chưa ghi gì.');
  writeRowRuns_(sh, values, Object.keys(changed).map(Number), n);
  if (add.length) sh.getRange(Math.max(sh.getLastRow(), 1) + 1, 1, add.length, n).setValues(add);
  if (them || capNhat || tat) afterWrite_('LuyenTap');
  return { them: them, capNhat: capNhat, tat: tat, tong: values.length + add.length };
}

/** Ghi lại các hàng đã đổi (chỉ số trong values, hàng Sheet = chỉ số + 2), mỗi khối liền nhau 1 lần setValues. */
function writeRowRuns_(sh, values, idx, n) {
  idx.sort(function (a, b) { return a - b; });
  var i = 0;
  while (i < idx.length) {
    var j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    sh.getRange(idx[i] + 2, 1, j - i + 1, n).setValues(values.slice(idx[i], idx[j] + 1).map(function (r) {
      var row = r.slice(0, n);
      while (row.length < n) row.push('');
      return row.map(safe_);
    }));
    i = j + 1;
  }
}

/** Số lượt làm mỗi câu (theo q) trong mọi bài luyện. */
function practiceUsage_() {
  var m = {};
  var info = sheetInfo_('KetQuaLuyenTap');
  if (!info || !info.col.chiTiet || info.lastRow < 2) return m;
  // chỉ đọc cột "Chi tiết (JSON)" (R-3)
  info.sh.getRange(2, info.col.chiTiet, info.lastRow - 1, 1).getValues().forEach(function (r) {
    parseJson_(r[0], []).forEach(function (d) { if (d.q) m[d.q] = (m[d.q] || 0) + 1; });
  });
  return m;
}

function apiAdminPracticeList_(req) {
  requireTeacher_(req);
  var idx = poolIndex_();
  var blocked = blockedBankIds_();
  var f = req.filter || {};
  var lop = Math.floor(num_(f.lop)), chuong = arr_(f.chuong), bai = arr_(f.bai), loai = arr_(f.loai);
  var bat = str_(f.bat).toUpperCase(), q = fold_(str_(f.q));
  var all = idx.rows;
  var rows = all.filter(function (x) {
    if (lop && x.lop !== lop) return false;
    if (chuong.length && chuong.indexOf(x.chuong) < 0) return false;
    if (bai.length && bai.indexOf(x.bai) < 0) return false;
    if (loai.length && loai.indexOf(x.loai) < 0) return false;
    if (bat === 'CO' && !x.bat) return false;
    if (bat === 'KHONG' && x.bat) return false;
    if (bat === 'DANG_THI' && !blocked[x.maKho]) return false;
    if (q && fold_(x.maKho).indexOf(q) < 0) return false;
    return true;
  });
  var size = Math.max(1, Math.min(100, Math.floor(num_(req.size)) || 20));
  var page = Math.max(1, Math.floor(num_(req.page)) || 1);
  var slice = rows.slice((page - 1) * size, page * size);
  var full = poolGet_(slice.map(function (x) { return x.maKho; }));
  var used = practiceUsage_();
  var tree = {}, order = [], lops = {};
  all.forEach(function (x) {
    if (x.lop) lops[x.lop] = 1;
    var k = x.chuong + '\u0001' + x.bai;
    if (!tree[k]) { tree[k] = { chuong: x.chuong, bai: x.bai, n: 0 }; order.push(k); }
    tree[k].n++;
  });
  return {
    tong: rows.length, page: page, size: size, choLuyenTap: practiceOn_(),
    dem: {
      tong: all.length, bat: all.filter(function (x) { return x.bat; }).length,
      dangThi: all.filter(function (x) { return blocked[x.maKho]; }).length
    },
    lop: Object.keys(lops).map(Number).sort(function (a, b) { return a - b; }),
    cay: order.map(function (k) { return tree[k]; }),
    items: slice.map(function (x) {
      var fq = full[x.maKho] || {};
      return {
        maKho: x.maKho, lop: x.lop, chuong: x.chuong, bai: x.bai, loai: x.loai, phan: fq.phan || ({ TN: 1, DS: 2, TL: 3 })[x.loai],
        mucDo: x.mucDo, bat: x.bat, dangThi: !!blocked[x.maKho], soLuot: used[x.maKho] || 0, coHinh: !!fq.hinhAnh,
        tom: String(fq.noiDung || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, BANK_TOM_CHARS)
      };
    })
  };
}

/** Bật/tắt câu trong pool: {maKho[], bat}. Chỉ sửa ô "Bật" (và "Cập nhật") của hàng có mã khớp, đọc thẳng Sheet trong khóa. */
function apiAdminPracticeToggle_(req) {
  requireTeacher_(req);
  var codes = toSet_(arr_(req.maKho));
  var on = yes_(req.bat);
  if (!Object.keys(codes).length) throw new Error('Chưa chọn câu nào.');
  return withLock_(function () {
    var sh = ss_().getSheetByName('LuyenTap');
    if (!sh || sh.getLastRow() < 2) return { n: 0 };
    var header = headerOf_(sh);
    var n = header.length;
    var values = sh.getRange(2, 1, sh.getLastRow() - 1, n).getValues();
    var cMa = header.indexOf(labelOf_('LuyenTap', 'maKho')), cBat = header.indexOf(labelOf_('LuyenTap', 'bat')), cCap = header.indexOf(labelOf_('LuyenTap', 'capNhat'));
    var now = nowIso_(), changed = [];
    values.forEach(function (row, i) {
      if (codes[str_(cell_(row[cMa]))] && yes_(row[cBat]) !== on) { row[cBat] = on ? 'CO' : 'KHONG'; row[cCap] = now; changed.push(i); }
    });
    // chỉ ghi ô "Bật" và "Cập nhật" (không ghi lại nội dung), mỗi khối hàng liền nhau 1 lần
    var k = 0;
    while (k < changed.length) {
      var e = k;
      while (e + 1 < changed.length && changed[e + 1] === changed[e] + 1) e++;
      var len = e - k + 1;
      sh.getRange(changed[k] + 2, cBat + 1, len, 1).setValues(changed.slice(k, e + 1).map(function (i) { return [values[i][cBat]]; }));
      if (cCap >= 0) sh.getRange(changed[k] + 2, cCap + 1, len, 1).setValues(changed.slice(k, e + 1).map(function () { return [now]; }));
      k = e + 1;
    }
    if (changed.length) afterWrite_('LuyenTap');
    return { n: changed.length };
  });
}

/* =====================================================================
 *  SỔ TAY CÁ NHÂN (Pha 7a) — docs/spec/pha-7-so-tay.md
 *  Trạng thái, số lần sai, màu… tính lại mỗi lần từ KetQua + KetQuaLuyenTap (không lưu bản sao).
 *  Trang SoTay chỉ giữ thứ học sinh nhập (loại lỗi tự chọn, ghi chú — Pha 7b).
 * ===================================================================== */

var NB_OFF = 'Giáo viên đang tắt sổ tay.';
var NB_ITEM_MAX = 20;                        // notebookItem: tối đa 20 câu mỗi lần
var NB_LAP_LAI_CAU = 3, NB_LAP_LAI_DE = 2;   // loại lỗi "lặp lại": ≥ 3 câu đỏ ở ≥ 2 đề (§4)
var NB_CHUNG = '_CHUNG';                     // khóa ghi chú chung trong SoTay
var NB_HIDDEN_NOTE = 'Đáp án và lời giải sẽ hiện khi đề đóng và thầy công bố lời giải.';
var NB_LOAI = {
  CONG_THUC: { ten: 'Nhớ nhầm công thức', nhom: 'SAI_NGOO' },
  DOC_DE: { ten: 'Đọc sai đề / bỏ sót dữ kiện', nhom: 'SAI_NGOO' },
  TINH_TOAN: { ten: 'Tính toán / quên đổi đơn vị', nhom: 'SAI_NGOO' },
  SOT: { ten: 'Sót ý / sót câu / quên không làm', nhom: 'SAI_NGOO' },
  HONG_KT: { ten: 'Chưa biết làm', nhom: 'HONG_KT' },
  DOAN_MO: { ten: 'Đoán mò', nhom: 'HONG_KT' },
  CHUA_RO: { ten: 'Chưa phân loại', nhom: 'HONG_KT' }
};
var NB_SAI_NGOO = ['CONG_THUC', 'DOC_DE', 'TINH_TOAN', 'SOT'];

/** Mặc định BẬT (Sheet cũ chưa có khóa BAT_SO_TAY cũng coi là bật). */
function notebookOn_() {
  var v = getSetting_('BAT_SO_TAY');
  return v === '' ? true : yes_(v);
}
function requireNotebookOn_() { if (!notebookOn_()) throw new Error(NB_OFF); }

/** Giây trả lời của câu stt (máy khách gửi trong req.times): số nguyên 0 … usedSec, sai thì bỏ (null). */
function answerTime_(times, stt, usedSec) {
  if (!times || typeof times !== 'object') return null;
  var v = times[stt];
  if (v == null || v === '' || typeof v === 'boolean') return null;
  v = Number(v);
  if (!isFinite(v) || v < 0 || v > usedSec) return null;
  return Math.round(v);
}

function dayOf_(t) { return Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd'); }

/** Mọi lần trả lời của học sinh (đề thi + luyện tập), cũ → mới. key = maKho, hoặc examId#stt / qid luyện tập. */
function nbEvents_(st) {
  var ev = [];
  rowsWhere_('KetQua', 'studentId', st.id).forEach(function (r) {
    var t = timeOf_(r.nopLuc);
    parseJson_(r.chiTiet, []).forEach(function (d) {
      ev.push({ t: t, key: d.k || (r.examId + '#' + d.s), sai: num_(d.sc) < num_(d.m) - 1e-9, src: r.examId, td: r.tieuDe, nop: r.nopLuc,
        rid: r.id, ex: r.examId, s: num_(d.s), k: d.k || '', h: d.h || '', a: d.a == null ? '' : String(d.a), n: d.n, l: d.l, p: d.p, md: d.md, cd: d.cd });
    });
  });
  rowsWhere_('KetQuaLuyenTap', 'studentId', st.id).forEach(function (r) {
    if (nrChuaTinh_(r)) return; // Pha 18: thi thử nộp trắng không vào Sổ tay
    var t = timeOf_(r.nopLuc);
    var dung = [], saiL = [];
    parseJson_(r.chiTiet, []).forEach(function (d) {
      if (!d.q || d.gone) return;
      var sai = num_(d.sc) < num_(d.m) - 1e-9, key = d.k || d.q;
      (sai ? saiL : dung).push({ t: t, key: key, sai: sai, src: r.id, td: r.tieuDe, nop: r.nopLuc, luyen: 1,
        rid: r.id, q: d.q, s: num_(d.s), k: d.k || '', h: d.h || '', a: d.a == null ? '' : String(d.a), n: d.n, l: d.l, p: d.p, md: d.md, cd: d.cd });
      // Pha 7c: câu khắc phục (goc) — đúng/sai tính cho câu gốc (chỉ đổi màu, không thành "lần sai" mới của câu gốc)
      if (d.goc && str_(d.goc) !== key) (sai ? saiL : dung).push({ t: t, key: str_(d.goc), sai: sai, phu: 1, src: r.id });
    });
    // Vòng 2 (R-1): trong cùng một bài, mọi lần làm đúng (kể cả câu khắc phục) xếp trước, lần sai xếp sau
    // → câu gốc làm lại sai hoặc câu khắc phục sai thì câu gốc về đỏ
    dung.concat(saiL).forEach(function (e) { ev.push(e); });
  });
  ev.forEach(function (e, i) { e.i = i; });
  ev.sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); });
  return ev;
}

/**
 * Câu hiện tại ứng với một lần làm (ref = {ex|q, s, k, h}). → { q, daSua, eid }.
 * Câu đề thi: theo stt; có mã kho mà ô stt đã đổi câu → tìm lại theo mã trong đề, rồi trong pool.
 * Câu nhập tay bị sửa (mã băm khác) → daSua (vẫn hiện nội dung lúc xem). Ô stt nay là câu kho khác → coi như gỡ.
 */
function nbResolve_(refs, full) {
  var out = [], needPool = {};
  var qsOf = {};
  var examQs = function (eid) { return qsOf[eid] || (qsOf[eid] = examQuestions_(eid)); };
  refs.forEach(function (ref, i) {
    var eid = ref.ex || (ref.q && ref.q.lastIndexOf('#') > 0 ? ref.q.slice(0, ref.q.lastIndexOf('#')) : '');
    var stt = ref.ex ? ref.s : (eid ? Math.floor(num_(ref.q.slice(ref.q.lastIndexOf('#') + 1))) : 0);
    var r = { q: null, daSua: false, eid: eid };
    if (eid) {
      var qs = examQs(eid);
      var q = qs.filter(function (x) { return x.stt === stt; })[0] || null;
      if (ref.k && (!q || q.maKho !== ref.k)) q = qs.filter(function (x) { return x.maKho === ref.k; })[0] || null;
      if (q && !ref.k && q.maKho) q = null;
      if (q && !q.maKho && ref.h && contentHash_(q) !== ref.h) r.daSua = true;
      r.q = q;
    }
    if (!r.q && ref.k) needPool[ref.k] = 1;
    out[i] = r;
  });
  // Vòng 2 (R-1): câu pool chỉ cần chương/bài/mức độ → lấy từ chỉ mục (không đọc hàng); cần đáp án → đọc hàng theo khối gộp
  var codes = Object.keys(needPool);
  if (codes.length) {
    var idx = poolIndex_();
    var want = {};
    refs.forEach(function (ref, i) { if (!out[i].q && ref.k && (!full || full[i])) want[ref.k] = 1; });
    var got = nbPoolGet_(Object.keys(want));
    refs.forEach(function (ref, i) {
      if (out[i].q || !ref.k) return;
      if (got[ref.k]) out[i].q = got[ref.k];
      else if (full && !full[i] && idx.byMa[ref.k]) {
        var x = idx.byMa[ref.k];
        out[i].q = { maKho: x.maKho, chuong: x.chuong, bai: x.bai, mucDo: x.mucDo, loai: x.loai, chuDe: bankTopic_(x.bai, x.chuong) };
      }
    });
  }
  return out;
}

/** Như poolGet_ nhưng đọc các hàng theo khối GỘP (ít lần gọi Sheet hơn khi hàng nằm rải rác). */
function nbPoolGet_(codes) {
  if (!codes.length) return {};
  var tryOnce = function (idx) {
    var info = poolSheetInfo_();
    var out = {}, stale = false;
    if (!info) return { out: out, stale: false };
    var want = codes.map(function (c) { return idx.byMa[c]; }).filter(Boolean).map(function (x) { return x.hang; });
    var got = readRowRuns_(info, want, true);
    codes.forEach(function (c) {
      var x = idx.byMa[c];
      if (!x) return;
      var r = got[x.hang];
      if (!r || str_(r.maKho) !== c) { stale = true; return; }
      out[c] = poolQuestion_(r);
    });
    return { out: out, stale: stale };
  };
  var r = tryOnce(poolIndex_());
  if (r.stale) r = tryOnce(poolIndex_({ refresh: true }));
  return r.out;
}

/**
 * Phiên bản dữ liệu sổ tay của MỘT học sinh (Vòng 2, R-1): đổi khi chính học sinh đó nộp bài, nên học sinh khác nộp
 * không làm mất đệm sổ tay của em. Sửa tay trang KetQua thì đệm tự hết sau CACHE_SECONDS.
 */
function nbVer_(sid, bump) {
  var cache = scriptCache_();
  if (!cache) return null;
  var k = 'nbv_' + sid;
  var v = bump ? null : cache.get(k);
  if (!v) { v = newGen_(); try { cache.put(k, v, GEN_SECONDS); } catch (e) { return null; } }
  return v;
}

/** Đáp án + lời giải đã công bố chưa (luật Pha 4: đề đã đóng và cho xem lời giải; mã kho không nằm trong đề đang thi). */
function nbPublished_(eid, q, k, exams, blocked, now) {
  if (eid) { var e = exams[eid]; if (!e || examLocked_(e, now)) return false; }
  var code = (q && q.maKho) || k;
  return !(code && blocked[code]);
}

/**
 * Máy đoán loại lỗi (§3). Phép đoán cần so với đáp án đúng chỉ chạy khi đáp án đã công bố — tránh lộ đáp án của đề đang mở.
 * → { ma, y?, canHoi }
 */
function nbGuess_(ev, q, pub, daSua) {
  var a = String(ev.a == null ? '' : ev.a).trim();
  if (ev.l === 'DS' ? (a === '' || a.indexOf('_') >= 0) : a === '') return { ma: 'SOT', canHoi: false };
  if (!pub || !q || daSua) return { ma: 'CHUA_RO', canHoi: false };
  if (ev.l === 'DS' && num_(ev.n) === 3) return { ma: 'SOT', canHoi: true };
  if (ev.l === 'TL') {
    var an = parseNum_(a);
    var ds = String(q.dapAn == null ? '' : q.dapAn).split('|').map(function (k) { return parseNum_(k.trim()); }).filter(function (x) { return !isNaN(x); });
    if (!isNaN(an) && an !== 0 && ds.length) {
      for (var i = 0; i < ds.length; i++) {
        var r = ds[i] ? an / ds[i] : 0;
        if (r > 0) {
          var n = Math.round(Math.log(r) / Math.LN10);
          if (n !== 0 && Math.abs(r / Math.pow(10, n) - 1) <= 0.01) return { ma: 'TINH_TOAN', y: 'DON_VI', canHoi: false };
        }
      }
      for (var j = 0; j < ds.length; j++) {
        var d = ds[j];
        if (!d) continue;
        if (Math.abs(an + d) <= Math.abs(d) * 0.01) return { ma: 'TINH_TOAN', y: 'BAM_MAY', canHoi: true };
        if (Math.abs(an - d) <= Math.abs(d) * 0.1) return { ma: 'TINH_TOAN', y: 'BAM_MAY', canHoi: true };
      }
    }
  }
  return { ma: 'CHUA_RO', canHoi: false };
}

/** Hàng SoTay của học sinh → { key: hàng } (bỏ hàng sai mã HS). */
function nbRows_(st) {
  var m = {};
  rowsWhere_('SoTay', 'studentId', st.id).forEach(function (r) { if (r.key) m[str_(r.key)] = r; });
  return m;
}

/** Màu của một nhóm câu: đỏ = lặp lại (≥ 3 câu đỏ ở ≥ 2 đề), vàng = còn câu chưa khắc phục, xanh = đã khắc phục hết. */
function nbGroupColor_(its) {
  var red = its.filter(function (x) { return x.mau === 'do'; });
  var srcs = {};
  red.forEach(function (x) { srcs[x._src] = 1; });
  if (red.length >= NB_LAP_LAI_CAU && Object.keys(srcs).length >= NB_LAP_LAI_DE) return 'do';
  return its.some(function (x) { return x.mau !== 'xanh'; }) ? 'vang' : 'xanh';
}

/** Tính sổ tay của học sinh (có đệm 60 giây, đổi theo thế hệ các trang liên quan). Giữ trường nội bộ _ref/_src. */
function nbCompute_(st) {
  var mk = '__nb_' + st.id;
  if (MEMO_[mk]) return MEMO_[mk];
  var cache = scriptCache_(), ck = null;
  if (cache) {
    var gens = ['DeThi', 'CauHoi', 'LuyenTap'].map(function (n) { return readGen_(cache, n); }); // Pha 7b: SoTay theo nbVer_ của từng học sinh
    var ver = nbVer_(st.id);
    if (ver && gens.every(Boolean)) ck = 'nb2_' + st.id + '_' + ver + '_' + gens.join('_');
    MEMO_['__nbck_' + st.id] = ck;
    if (ck) {
      try {
        var hit = parseJson_(cacheGetChunked_(cache, ck), null);
        if (hit && Array.isArray(hit.items)) return (MEMO_[mk] = hit);
      } catch (e) { /* tính lại */ }
    }
  }
  var evs = nbEvents_(st);
  var byKey = {}, order = [];
  evs.forEach(function (e) { if (!byKey[e.key]) { byKey[e.key] = []; order.push(e.key); } byKey[e.key].push(e); });
  var lastWrong = [];
  order.forEach(function (key) {
    var list = byKey[key], lw = -1, lwAll = -1;
    list.forEach(function (e, i) { if (e.sai) { lwAll = i; if (!e.phu) lw = i; } });
    // lw: lần sai thật gần nhất (để hiện câu); lwAll: kể cả câu khắc phục sai (để tính màu)
    if (lw >= 0) lastWrong.push({ key: key, list: list, lw: lw, lwAll: lwAll });
  });
  var rows = nbRows_(st);
  // chỉ đọc đầy đủ câu (cần đáp án) khi máy có thể phải đoán: Phần III đã trả lời, học sinh chưa tự chọn loại lỗi
  var full = lastWrong.map(function (x) {
    var ev = x.list[x.lw], tag = rows[x.key];
    return ev.l === 'TL' && String(ev.a == null ? '' : ev.a).trim() !== '' && !(tag && NB_LOAI[str_(tag.loai)] && str_(tag.loai) !== 'CHUA_RO');
  });
  var res = nbResolve_(lastWrong.map(function (x) { return x.list[x.lw]; }), full);
  var exams = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; });
  var blocked = blockedBankIds_();
  var now = Date.now();
  var items = lastWrong.map(function (x, i) {
    var ev = x.list[x.lw], r = res[i], q = r.q;
    var after = x.list.slice(x.lwAll + 1).filter(function (e) { return !e.sai; });
    var days = {};
    after.forEach(function (e) { if (e.t) days[dayOf_(e.t)] = 1; });
    var mau = Object.keys(days).length >= 2 ? 'xanh' : after.length ? 'vang' : 'do';
    var wrongs = x.list.filter(function (e) { return e.sai && !e.phu; });
    var srcs = {};
    wrongs.forEach(function (e) { srcs[e.src] = 1; });
    var pub = nbPublished_(r.eid, q, ev.k, exams, blocked, now);
    var tag = rows[x.key];
    var loi;
    if (tag && NB_LOAI[str_(tag.loai)] && str_(tag.loai) !== 'CHUA_RO') {
      var ct = parseJson_(tag.chiTiet, {}) || {};
      loi = { ma: str_(tag.loai), nguon: 'HS', canHoi: false };
      if (ct.y) loi.y = ct.y;
    } else {
      var g = nbGuess_(ev, q, pub, r.daSua);
      loi = { ma: g.ma, nguon: g.ma === 'CHUA_RO' ? '' : 'MAY', canHoi: !!g.canHoi };
      if (g.y) loi.y = g.y;
    }
    var chuong = str_(q && q.chuong), bai = str_(q && q.bai);
    if (!bai) bai = str_((q && q.chuDe) || ev.cd) || 'Khác';
    var src = ev.luyen ? { luyenTap: true, tieuDe: ev.td || 'Luyện tập', nopLuc: ev.nop, stt: ev.s, resultId: ev.rid }
      : { examId: ev.ex, tieuDe: (exams[ev.ex] && exams[ev.ex].tieuDe) || ev.td, nopLuc: ev.nop, stt: ev.s, resultId: ev.rid };
    return {
      key: x.key, nguon: src, loai: ev.l, phan: ev.p, chuong: chuong || 'Chưa rõ chương', bai: bai, mucDo: (q && q.mucDo) || ev.md || '',
      lanSai: wrongs.length, soDe: Object.keys(srcs).length, mau: mau, loi: loi, coGhiChu: !!(tag && str_(tag.ghiChu)),
      congBo: pub, daSua: r.daSua, go: !q, _dung: Object.keys(days).sort().pop() || '', // Pha 20: ngày làm đúng lại gần nhất
      _src: ev.src, _ref: { ex: ev.ex || '', q: ev.q || '', s: ev.s, k: ev.k, h: ev.h, a: ev.a, n: ev.n, t: ev.t, rid: ev.rid, luyen: ev.luyen ? 1 : 0 }
    };
  });
  var tongHop = nbSummary_(items);
  var out = { items: items, tongHop: tongHop, ghiChuChung: rows[NB_CHUNG] ? str_(rows[NB_CHUNG].ghiChu) : '', nhacNho: nbReminders_(tongHop) };
  if (ck) { try { cachePutChunked_(cache, ck, JSON.stringify(out), CACHE_SECONDS, CACHE_MAX_BYTES); } catch (e) { /* bỏ qua */ } }
  return (MEMO_[mk] = out);
}

function nbSummary_(items) {
  var tong = items.length;
  var pct = function (n) { return tong ? Math.round(n / tong * 100) : 0; };
  var sev = { do: 0, vang: 1, xanh: 2 };
  var saiNgoo = NB_SAI_NGOO.map(function (ma) {
    var its = items.filter(function (x) { return x.loi.ma === ma; });
    var mau = its.length ? nbGroupColor_(its) : 'xanh';
    return { ma: ma, ten: NB_LOAI[ma].ten, so: its.length, tiLe: pct(its.length), mau: mau, lapLai: mau === 'do',
      con: its.filter(function (x) { return x.mau !== 'xanh'; }).length };
  }).filter(function (x) { return x.so; }).sort(function (a, b) { return (sev[a.mau] - sev[b.mau]) || (b.so - a.so); });
  var hong = items.filter(function (x) { return NB_LOAI[x.loi.ma].nhom !== 'SAI_NGOO'; });
  var byCh = {}, chOrder = [];
  hong.forEach(function (x) { if (!byCh[x.chuong]) { byCh[x.chuong] = []; chOrder.push(x.chuong); } byCh[x.chuong].push(x); });
  var chuong = chOrder.map(function (c) {
    var its = byCh[c], byBai = {}, baiOrder = [];
    its.forEach(function (x) { if (!byBai[x.bai]) { byBai[x.bai] = 0; baiOrder.push(x.bai); } byBai[x.bai]++; });
    var mau = nbGroupColor_(its);
    return { chuong: c, so: its.length, mau: mau, lapLai: mau === 'do', bai: baiOrder.map(function (b) { return { bai: b, so: byBai[b] }; }) };
  }).sort(function (a, b) { return (b.so - a.so) || sortVi_(a.chuong, b.chuong); });
  var dem = function (ma) { return items.filter(function (x) { return x.loi.ma === ma; }).length; };
  var tiLe = NB_SAI_NGOO.map(function (ma) { return { ma: ma, ten: NB_LOAI[ma].ten, so: dem(ma) }; })
    .concat([{ ma: 'HONG_KT', ten: 'Hổng kiến thức', so: dem('HONG_KT') + dem('DOAN_MO') }, { ma: 'CHUA_RO', ten: 'Chưa phân loại', so: dem('CHUA_RO') }])
    .filter(function (x) { return x.so; }).map(function (x) { return Object.assign(x, { tiLe: pct(x.so) }); });
  return {
    tong: tong, chuaKhacPhuc: items.filter(function (x) { return x.mau === 'do'; }).length,
    lapLai: saiNgoo.filter(function (x) { return x.lapLai; }).length,
    tiLe: tiLe, saiNgoo: saiNgoo,
    hongKT: { so: hong.length, doanMo: dem('DOAN_MO'), chuaRo: dem('CHUA_RO'), chuong: chuong }
  };
}

/* ---------- Pha 7b: học sinh tự phân loại, ghi chú, lời nhắc ---------- */

var NB_NOTE_MAX = 500;
var NB_TAG_MAX = 40;
var NB_Y = { TINH_TOAN: ['DON_VI', 'BAM_MAY'] };
/** Lời nhắc ngắn cho hộp "Điều cần nhớ" trước khi làm đề (§7). */
var NB_NHAC = {
  CONG_THUC: 'Trước khi thay số, nhắc lại tên gợi nhớ và điều kiện dùng của công thức.',
  DOC_DE: 'Gạch chân từ khóa trước khi làm: SAI, không, ít nhất, làm tròn, đơn vị của kết quả.',
  TINH_TOAN: 'Đổi mọi dữ kiện về đơn vị chuẩn (m, kg, s, Pa, J) trước khi thay số; ước lượng kết quả trước khi bấm máy.',
  SOT: 'Chia giờ cho từng phần, chừa vài phút cuối dò lại; không để trống câu nào, nhất là từng ý Phần II.'
};
/** Tối đa 3 loại "sai ngoo" còn đỏ/vàng, nặng nhất trước (tongHop.saiNgoo đã sắp). */
function nbReminders_(t) {
  return t.saiNgoo.filter(function (x) { return x.mau !== 'xanh'; }).slice(0, 3)
    .map(function (x) { return { ma: x.ma, ten: x.ten, mau: x.mau, lapLai: x.lapLai, nhac: NB_NHAC[x.ma] }; });
}

function nbKeywords_() {
  return str_(getSetting_('TU_KHOA_DOC_SAI')).split(';').map(function (x) { return str_(x).toLowerCase(); })
    .filter(function (x, i, a) { return x && x.length <= 40 && a.indexOf(x) === i; }).slice(0, 60);
}

/** Thời gian của bài chứa lần sai: phút làm đề + giây làm xong từng phần (lần sửa đáp án cuối trong phần). */
function nbTimes_(ref, exams, sid) {
  if (!ref || !ref.rid) return null;
  var r = rowsWhere_(ref.luyen ? 'KetQuaLuyenTap' : 'KetQua', 'studentId', sid).filter(function (x) { return x.id === ref.rid; })[0];
  if (!r) return null;
  var xong = {}, coT = false;
  parseJson_(r.chiTiet, []).forEach(function (d) {
    if (d.t == null || d.t === '') return;
    coT = true;
    var p = String(d.p || '');
    xong[p] = Math.max(xong[p] || 0, num_(d.t));
  });
  var e = !ref.luyen && exams ? exams[r.examId] : null;
  return { phut: e ? num_(e.thoiGian) : 0, daLam: num_(r.thoiGianGiay), xong: coT ? xong : null };
}

/**
 * Ghi các hàng SoTay của MỘT học sinh: entries [{key, fields}]. Gọi trong withLock_.
 * Vòng 2 (R-1): đọc trang một lần; hàng có sẵn được sửa tại chỗ sau khi kiểm ô Mã HS + Khóa câu của chính hàng đó (R-5);
 * hàng mới gộp vào một lần appendRows_; đặt thế hệ đệm một lần.
 */
function nbWriteRows_(st, entries) {
  if (!entries.length) return;
  var have = {};
  readTable_('SoTay', { fresh: true }).forEach(function (r) {
    if (str_(r.studentId) === st.id && r.key && !have[str_(r.key)]) have[str_(r.key)] = r._row;
  });
  var now = fmtDateTime_(new Date());
  var add = [], upd = [];
  entries.forEach(function (en) {
    var obj = Object.assign({ capNhat: now }, en.fields);
    if (have[en.key]) upd.push({ row: have[en.key], key: en.key, obj: obj });
    else add.push(Object.assign({ studentId: st.id, key: en.key, loai: '', nguon: '', chiTiet: '', ghiChu: '' }, obj));
  });
  if (upd.length) {
    var sh = sheet_('SoTay');
    var header = headerOf_(sh);
    var cS = header.indexOf(labelOf_('SoTay', 'studentId')), cK = header.indexOf(labelOf_('SoTay', 'key'));
    upd.forEach(function (u) {
      var cur = sh.getRange(u.row, 1, 1, header.length).getValues()[0];
      if (str_(cell_(cur[cS])) !== st.id || str_(cell_(cur[cK])) !== u.key) {
        throw new Error('Dữ liệu trang tính "SoTay" vừa thay đổi, không xác định được dòng cần ghi. Hãy tải lại trang rồi thử lại.');
      }
      sh.getRange(u.row, 1, 1, header.length).setValues([rowFromObj_('SoTay', header, u.obj, cur)]);
    });
    if (!add.length) afterWrite_('SoTay');
  }
  if (add.length) appendRows_('SoTay', add);
}

/** Chi tiết lỗi học sinh gửi: chỉ giữ vài trường chữ ngắn (đại lượng, đơn vị…). */
function nbCleanDetail_(c, y) {
  var out = {};
  if (y) out.y = y;
  if (c && typeof c === 'object') ['dl', 'dvEm', 'dvDung'].forEach(function (k) {
    var v = str_(c[k]);
    if (v && v.length <= 30) out[k] = v;
  });
  return out;
}

/**
 * Học sinh chọn loại lỗi cho các câu trong sổ tay: items [{key, ma, y?, chiTiet?}] (≤ 40).
 * ma = '' → bỏ lựa chọn của em (quay về máy đoán). Từ chối khóa không có trong sổ tay của em.
 */
function apiNotebookTag_(req) {
  var st = requireStudent_(req);
  requireNotebookOn_();
  var items = Array.isArray(req.items) ? req.items : [];
  if (!items.length) return { n: 0 };
  if (items.length > NB_TAG_MAX) throw new Error('Mỗi lần lưu tối đa ' + NB_TAG_MAX + ' câu.');
  var nb = nbCompute_(st);
  var have = {};
  nb.items.forEach(function (x) { have[x.key] = 1; });
  var clean = items.map(function (it) {
    var key = str_(it && it.key), ma = str_(it && it.ma);
    if (!have[key]) throw new Error('Câu này không có trong sổ tay của em.');
    if (ma && (!NB_LOAI[ma] || ma === 'CHUA_RO')) throw new Error('Loại lỗi không hợp lệ.');
    var y = ma && NB_Y[ma] && NB_Y[ma].indexOf(str_(it.y)) >= 0 ? str_(it.y) : '';
    return { key: key, ma: ma, chiTiet: ma ? nbCleanDetail_(it.chiTiet, y) : {} };
  });
  // trùng khóa trong một lần gửi: lấy mục cuối
  var last = {};
  clean.forEach(function (c) { last[c.key] = c; });
  withLock_(function () {
    nbWriteRows_(st, Object.keys(last).map(function (k) {
      var c = last[k];
      return { key: k, fields: { loai: c.ma, nguon: c.ma ? 'HS' : '', chiTiet: c.ma ? JSON.stringify(c.chiTiet) : '' } };
    }));
  });
  nbVer_(st.id, true);
  var out = { n: clean.length };
  var xp = xpView_(xpForNotes_(st, Object.keys(last))); // Pha 10: phân loại lỗi + ghi chú
  if (xp) out.xp = xp;
  return out;
}

/** Ghi chú của học sinh cho một câu (key) hoặc ghi chú chung (key = "_CHUNG"); cắt 500 ký tự. */
function apiNotebookNote_(req) {
  var st = requireStudent_(req);
  requireNotebookOn_();
  var key = str_(req.key);
  if (key !== NB_CHUNG) {
    var nb = nbCompute_(st);
    if (!nb.items.some(function (x) { return x.key === key; })) throw new Error('Câu này không có trong sổ tay của em.');
  }
  var text = String(req.text == null ? '' : req.text).replace(/\r\n?/g, '\n').slice(0, NB_NOTE_MAX);
  withLock_(function () {
    nbWriteRows_(st, [{ key: key, fields: { ghiChu: text } }]);
    // Vòng 2 (R-3): ghi chú không đổi màu/loại lỗi → sửa luôn bản đệm, không bắt tính lại cả sổ tay.
    // Vòng 3 (V2-3): vá trong khóa, đọc lại bản đệm mới nhất, để hai lần lưu cùng lúc không đè bản vá của nhau.
    delete MEMO_['__nb_' + st.id];
    nbPatchCache_(st, function (nb) {
      if (key === NB_CHUNG) nb.ghiChuChung = text;
      else nb.items.forEach(function (x) { if (x.key === key) x.coGhiChu = !!str_(text); });
    });
  });
  var out = { ok: true, text: text };
  var xp = key === NB_CHUNG ? null : xpView_(xpForNotes_(st, [key])); // Pha 10
  if (xp) out.xp = xp;
  return out;
}

/**
 * Các câu sai của MỘT bài làm (để hiện khung "Em sai vì sao?" sau khi nộp): [{stt, key, loai, phan, loi, lanSai, lapLai}].
 * Không có nội dung câu (trang kết quả đã có). Chỉ bài của chính học sinh.
 */
function apiNotebookResult_(req) {
  var st = requireStudent_(req);
  requireNotebookOn_();
  var id = str_(req.resultId);
  var luyen = id.indexOf('LT') === 0;
  var r = rowsWhere_(luyen ? 'KetQuaLuyenTap' : 'KetQua', 'id', id).filter(function (x) { return x.studentId === st.id; })[0];
  if (!r) throw new Error('Không tìm thấy bài làm.');
  if (luyen && nrGiuLoiGiai_(r)) return { resultId: id, items: [], daPhanLoai: true }; // Pha 18, KT-1
  var nb = nbCompute_(st);
  var byKey = {};
  nb.items.forEach(function (x) { byKey[x.key] = x; });
  var lap = {}, soLoai = {};
  nb.tongHop.saiNgoo.forEach(function (x) { if (x.lapLai) lap[x.ma] = 1; soLoai[x.ma] = x.so; });
  var out = [];
  parseJson_(r.chiTiet, []).forEach(function (d) {
    if (!(num_(d.sc) < num_(d.m) - 1e-9)) return;
    var key = luyen ? (d.k || d.q) : (d.k || (r.examId + '#' + d.s));
    var x = byKey[key];
    if (!key || !x) return;
    out.push({ stt: num_(d.s), key: key, loai: d.l, phan: d.p, loi: x.loi, lanSai: x.lanSai, lapLai: !!lap[x.loi.ma], soCauLoai: soLoai[x.loi.ma] || 0 });
  });
  return { resultId: id, items: out, daPhanLoai: out.length > 0 && out.every(function (x) { return x.loi.nguon === 'HS'; }) };
}

/**
 * Sửa bản sổ tay đang đệm của học sinh (cùng khóa đệm). Vòng 3 (V3-1): chỉ vá khi bản đệm đang có;
 * không có thì thôi (lần đọc sau tự tính lại) — không tính lại cả sổ tay trong lúc giữ khóa ghi.
 */
function nbPatchCache_(st, fn) {
  var cache = scriptCache_();
  if (!cache) return;
  var gens = ['DeThi', 'CauHoi', 'LuyenTap'].map(function (n) { return readGen_(cache, n); });
  var ver = nbVer_(st.id);
  if (!ver || !gens.every(Boolean)) return;
  var ck = 'nb2_' + st.id + '_' + ver + '_' + gens.join('_');
  try {
    var nb = parseJson_(cacheGetChunked_(cache, ck), null);
    if (!nb || !Array.isArray(nb.items)) return;
    fn(nb);
    cachePutChunked_(cache, ck, JSON.stringify(nb), CACHE_SECONDS, CACHE_MAX_BYTES);
  } catch (e) { /* bỏ qua: đệm tự hết hạn */ }
}

/* ---------- Pha 7c: đề khắc phục ---------- */

var NB_MAU_DE = {
  // Pha 20 (B1): một nút "Sửa câu sai" — làm lại đúng câu đã sai, đỏ trước vàng; thiếu thì thêm câu tương tự. Hai mẫu cũ giữ cho giao diện chưa tải lại
  SUA_CAU: { ten: 'Sửa câu sai', so: 5, goc: 5, phut: 7 },
  ON_NHANH: { ten: 'Ôn trước giờ kiểm tra', so: 5, goc: 2, phut: 7 },
  MUOI_CAU: { ten: 'Đề khắc phục', so: 10, goc: 4, phut: 15 },
  MOT_LOI: { ten: 'Ôn một lỗi', so: 5, goc: 2, phut: 7 }
};

/** Màu hiện tại của mọi câu trong sổ tay: { key: 'do' | 'vang' | 'xanh' }. */
function nbColors_(st) {
  var m = {};
  nbCompute_(st).items.forEach(function (x) { m[x.key] = x.mau; });
  return m;
}

/**
 * Câu sai gốc làm lại được trong luyện tập → qid (maKho của pool đang bật, hoặc examId#stt của đề đã công bố); không thì null.
 * Cùng luật với "Luyện câu đã sai" (Pha 4): không bị chặn, đề đã đóng + cho xem lời giải, câu nhập tay chưa bị sửa.
 */
function nbRedoQid_(x, ctx) {
  var ref = x._ref || {};
  if (ref.k) {
    if (ctx.blocked[ref.k]) return null;
    var px = ctx.pool.byMa[ref.k];
    if (px && px.bat) return ref.k;
  }
  var eid = ref.ex || (ref.q && ref.q.lastIndexOf('#') > 0 ? ref.q.slice(0, ref.q.lastIndexOf('#')) : '');
  if (!eid) return null;
  var e = ctx.exams[eid];
  if (!e || examLocked_(e, ctx.now)) return null;
  var qs = ctx.qsOf[eid] || (ctx.qsOf[eid] = examQuestions_(eid));
  var stt = ref.ex ? ref.s : Math.floor(num_(ref.q.slice(ref.q.lastIndexOf('#') + 1)));
  var q = ref.k ? qs.filter(function (z) { return z.maKho === ref.k; })[0] : qs.filter(function (z) { return z.stt === stt; })[0];
  if (!q) return null;
  if (!ref.k && (q.maKho || (ref.h && contentHash_(q) !== ref.h))) return null;
  if (q.maKho && ctx.blocked[q.maKho]) return null;
  return eid + '#' + q.stt;
}

/** Dữ liệu dùng chung khi tìm câu sai làm lại được. */
function nbRedoCtx_() {
  var exams = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; });
  return { exams: exams, blocked: blockedBankIds_(), pool: poolIndex_(), now: Date.now(), qsOf: {} };
}

/**
 * Pha 20 (B1): nút "Sửa câu sai" làm được gì ngay lúc này → { san, cho, mai, tuongTu }.
 * san: câu đỏ/vàng làm lại được ngay, trừ câu vừa làm đúng hôm nay (mai: số câu đó; làm lại cùng ngày không lên xanh); cho: câu còn chờ đề đóng mới làm lại được (không tính đề không bao giờ công bố lời giải);
 * tuongTu: kho luyện tập có câu cùng bài / cùng chương với một câu đỏ/vàng.
 */
function nbSuaCau_(st, nb) {
  var nay = dayOf_(Date.now());
  var out = { san: 0, cho: 0, mai: 0, tuongTu: false };
  var its = (nb || nbCompute_(st)).items.filter(function (x) {
    if (x.mau === 'xanh' || x.go) return false;
    if (x._dung === nay) { out.mai++; return false; }
    return true;
  });
  if (!its.length) return out;
  var ctx = nbRedoCtx_(), seen = {}, cua = {}, minh = {};
  its.forEach(function (x) {
    var ref = x._ref || {};
    if (ref.k) minh[ref.k] = 1;
    if (x.bai) cua['b' + x.bai] = 1;
    if (x.chuong) cua['c' + x.chuong] = 1;
    var qid = nbRedoQid_(x, ctx);
    if (qid) { if (!seen[qid]) { seen[qid] = 1; out.san++; } return; }
    var eid = ref.ex || (ref.q && ref.q.lastIndexOf('#') > 0 ? ref.q.slice(0, ref.q.lastIndexOf('#')) : ''), e = ctx.exams[eid];
    if (e && e.hienLoiGiai !== 'KHONG' && examLocked_(e, ctx.now)) out.cho++;
  });
  out.tuongTu = practiceCandidates_(st).some(function (c) { return !minh[c.maKho] && ((c.bai && cua['b' + c.bai]) || (c.chuong && cua['c' + c.chuong])); });
  return out;
}

/** Câu tương tự tốt nhất trong pool cho câu sai x: cùng bài (không có thì cùng chương), ưu tiên cùng mức độ, đúng phần, chưa làm. */
function nbSimilar_(x, cand, taken, done) {
  var pref = x.loi.ma === 'TINH_TOAN' ? 'TL' : x.loi.ma === 'SOT' ? 'DS' : x.loai;
  var best = null, bestScore = -1;
  // Vòng 2 (R-3): cand là { byBai, byChuong } — chỉ xét câu cùng bài, rồi cùng chương
  var list = (cand.byBai[x.bai] || []).concat(cand.byChuong[x.chuong] || []);
  list.forEach(function (c) {
    if (taken[c.maKho]) return;
    var sc = c.bai && c.bai === x.bai ? 100 : c.chuong && c.chuong === x.chuong ? 50 : 0;
    if (!sc) return;
    // Vòng 2 (K-1): đúng phần (Tính toán → Phần III, Sót → Phần II) ưu tiên hơn cùng mức độ
    if (c.loai === pref) sc += 20;
    if (c.mucDo && c.mucDo === x.mucDo) sc += 10;
    if (!done[c.maKho]) sc += 5;
    sc += Math.random();
    if (sc > bestScore) { bestScore = sc; best = c; }
  });
  return best;
}

/** Đề khắc phục (practiceStart kieu KHAC_PHUC, mau SUA_CAU | ON_NHANH | MUOI_CAU | MOT_LOI, ma?): câu gốc làm lại được + câu tương tự. */
function nbFixStart_(st, req, goal, moRong) {
  requireNotebookOn_();
  var key = str_(req.mau).toUpperCase(), mau = NB_MAU_DE[key];
  if (!mau) throw new Error('Mẫu đề khắc phục không hợp lệ.');
  var nb = nbCompute_(st);
  var its = nb.items.filter(function (x) { return x.mau !== 'xanh' && !x.go; });
  var tieuDe = mau.ten;
  if (key === 'MOT_LOI') {
    var ma = str_(req.ma).toUpperCase();
    if (ma !== 'HONG' && (!NB_LOAI[ma] || ma === 'CHUA_RO')) throw new Error('Loại lỗi không hợp lệ.');
    its = its.filter(function (x) { return ma === 'HONG' ? (x.loi.ma === 'HONG_KT' || x.loi.ma === 'DOAN_MO' || x.loi.ma === 'CHUA_RO') : x.loi.ma === ma; });
    tieuDe += ' — ' + (ma === 'HONG' ? 'Hổng kiến thức' : NB_LOAI[ma].ten);
  } else if (key === 'ON_NHANH' && !moRong) {
    var top = nb.tongHop.saiNgoo.filter(function (s) { return s.mau !== 'xanh' && its.some(function (x) { return x.loi.ma === s.ma; }); })[0];
    if (top) { its = its.filter(function (x) { return x.loi.ma === top.ma; }); tieuDe += ' — ' + top.ten; }
  }
  if (key === 'SUA_CAU' && its.length) { // Pha 20: câu vừa làm đúng hôm nay để hôm khác
    var nay = dayOf_(Date.now());
    its = its.filter(function (x) { return x._dung !== nay; });
    if (!its.length) throw new Error('Hôm nay em đã sửa hết rồi. Mai làm lại lần nữa là nhớ hẳn.');
  }
  if (!its.length) throw new Error('Sổ tay của em chưa có câu sai nào cần khắc phục cho mẫu đề này.');
  var sev = { do: 0, vang: 1, xanh: 2 };
  var hong = function (x) { return key === 'MUOI_CAU' && (x.loi.ma === 'HONG_KT' || x.loi.ma === 'DOAN_MO') ? 0 : 1; };
  its.sort(function (a, b) { return (hong(a) - hong(b)) || (sev[a.mau] - sev[b.mau]) || ((b._ref.t || 0) - (a._ref.t || 0)); });
  var ctx = nbRedoCtx_();
  var qids = [], goc = [], taken = {};
  its.forEach(function (x) { if (x._ref.k) taken[x._ref.k] = 1; });
  its.forEach(function (x) {
    if (qids.length >= mau.goc) return;
    var qid = nbRedoQid_(x, ctx);
    if (qid && qids.indexOf(qid) < 0) { qids.push(qid); goc.push(x.key); taken[qid] = 1; }
  });
  var nGoc = qids.length;
  var cand = { byBai: Object.create(null), byChuong: Object.create(null) }; // tên bài như "constructor" không đụng thuộc tính có sẵn
  practiceCandidates_(st).forEach(function (c) {
    if (c.bai) (cand.byBai[c.bai] = cand.byBai[c.bai] || []).push(c);
    if (c.chuong) (cand.byChuong[c.chuong] = cand.byChuong[c.chuong] || []).push(c);
  });
  var done = practiceDone_(rowsWhere_('KetQuaLuyenTap', 'studentId', st.id));
  // câu tương tự: chia vòng tròn cho các câu sai (nặng nhất trước), mỗi lượt một câu
  for (var round = 0; qids.length < mau.so && round < mau.so; round++) {
    var added = 0;
    for (var i = 0; i < its.length && qids.length < mau.so; i++) {
      var c = nbSimilar_(its[i], cand, taken, done);
      if (!c) continue;
      taken[c.maKho] = 1;
      qids.push(c.maKho); goc.push(its[i].key);
      added++;
    }
    if (!added) break;
  }
  // khách hàng Pha 19: loại lỗi đứng đầu không dựng được câu nào thì lấy mọi câu sai, không báo cụt
  if (!qids.length && key === 'ON_NHANH' && top) return nbFixStart_(st, req, goal, true);
  if (!qids.length) throw new Error('Chưa đủ câu để ôn: câu sai của em thuộc đề chưa công bố lời giải, và mục Luyện tập chưa có câu cùng bài. Em làm một đề nhanh trước nhé.');
  var notes = [];
  if (qids.length < mau.so) notes.push('Chỉ dựng được ' + qids.length + ' câu' + (qids.length > nGoc ? ' (' + nGoc + ' câu em từng sai, ' + (qids.length - nGoc) + ' câu tương tự)' : ' em từng sai') + ', chưa có thêm câu cùng bài.');
  return practiceIssue_(st, 'KHAC_PHUC', qids, goc, mau.phut, tieuDe, notes, goal);
}

/** Bỏ trường nội bộ (_ref, _src) trước khi gửi cho học sinh. */
function nbPublicItem_(x) {
  var o = {};
  Object.keys(x).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = x[k]; });
  return o;
}

/** Sổ tay của học sinh: danh sách câu đã sai (không có nội dung câu, đáp án, lời giải) + tổng hợp. */
function apiNotebook_(req) {
  var st = requireStudent_(req);
  requireNotebookOn_();
  var nb = nbCompute_(st);
  var out = { items: nb.items.map(nbPublicItem_), tongHop: nb.tongHop, ghiChuChung: nb.ghiChuChung, nhacNho: nb.nhacNho, tuKhoa: nbKeywords_() };
  if (practiceOn_()) out.suaCau = nbSuaCau_(st, nb); // Pha 20
  try { var hd = hdSoTay_(st, nb.items, Date.now()); if (hd) out.hoiDap = hd; } catch (eHd) { try { console.error('hdSoTay_: ' + (eHd && eHd.message || eHd)); } catch (x) { /* bỏ qua */ } } // Pha 16
  return out;
}

/** Công thức (trang CongThuc, đang bật) của bài chứa câu q: khớp tên bài, hoặc mã bài là tiền tố của mã câu kho. */
function nbFormulas_(q, bai) {
  var b = fold_(str_(bai)), code = str_(q && q.maKho);
  return readTable_('CongThuc').filter(function (r) {
    if (!yes_(r.bat) || !str_(r.congThuc)) return false;
    var rb = str_(r.bai);
    if (!rb) return false;
    return fold_(rb) === b || (code && code.indexOf(rb + '-') === 0);
  }).map(function (r) {
    return { ten: str_(r.ten), congThuc: str_(r.congThuc), tenGoiNho: str_(r.tenGoiNho), phamVi: str_(r.phamVi), dauHieu: str_(r.dauHieu), chuThich: str_(r.chuThich) };
  });
}

/**
 * Chi tiết câu trong sổ tay (≤ 20 câu): nội dung, câu trả lời của em; đáp án + lời giải CHỈ khi đã công bố.
 * Chỉ nhận khóa có trong sổ tay của chính học sinh.
 */
function apiNotebookItem_(req) {
  var st = requireStudent_(req);
  requireNotebookOn_();
  var keys = arr_(req.keys).filter(function (k, i, a) { return a.indexOf(k) === i; });
  if (!keys.length) return { items: [] };
  if (keys.length > NB_ITEM_MAX) throw new Error('Mỗi lần xem tối đa ' + NB_ITEM_MAX + ' câu.');
  var nb = nbCompute_(st);
  var byKey = {};
  nb.items.forEach(function (x) { byKey[x.key] = x; });
  keys.forEach(function (k) { if (!byKey[k]) throw new Error('Câu này không có trong sổ tay của em.'); });
  var its = keys.map(function (k) { return byKey[k]; });
  var res = nbResolve_(its.map(function (x) { return x._ref; }));
  var exams = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; });
  var blocked = blockedBankIds_();
  var now = Date.now();
  var rows = nbRows_(st);
  return {
    items: its.map(function (x, i) {
      var r = res[i], q = r.q, ref = x._ref;
      var pub = nbPublished_(r.eid, q, ref.k, exams, blocked, now);
      var tag = rows[x.key];
      var o = { key: x.key, loai: x.loai, phan: x.phan, answer: ref.a, nCorrect: ref.n == null ? null : ref.n, daSua: r.daSua,
        ghiChu: tag ? str_(tag.ghiChu) : '', chiTietLoi: tag ? (parseJson_(tag.chiTiet, {}) || {}) : {} };
      if (!q) { o.go = true; o.noiDung = 'Câu đã bị gỡ khỏi đề hoặc ngân hàng.'; o.thoiGian = nbTimes_(ref, exams, st.id); return o; }
      o.noiDung = q.noiDung; o.hinhAnh = q.hinhAnh; o.A = q.A; o.B = q.B; o.C = q.C; o.D = q.D;
      o.chuong = str_(q.chuong); o.bai = str_(q.bai) || x.bai; o.mucDo = q.mucDo || x.mucDo;
      if (pub) { o.dapAn = q.dapAn; o.loiGiai = q.loiGiai; }
      else { o.an = true; o.anNote = NB_HIDDEN_NOTE; }
      o.congThuc = nbFormulas_(q, o.bai);
      o.thoiGian = nbTimes_(ref, exams, st.id);
      return o;
    })
  };
}

/* =====================================================================
 *  TIỆN ÍCH DỮ LIỆU
 * ===================================================================== */

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh && OPTIONAL_SHEETS.indexOf(name) >= 0) sh = createOptionalSheet_(name); // chỉ gọi từ đường GHI (appendRows_…)
  if (!sh) throw new Error('Thiếu trang tính "' + name + '". Hãy chạy hàm setup() trong Apps Script.');
  return sh;
}

/** Tạo trang tính mới (Pha 4) với hàng tiêu đề và định dạng như setup(). Gọi trong withLock_. */
function createOptionalSheet_(name) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (sh) return sh;
  sh = ss.insertSheet(name);
  var labels = SCHEMA[name].map(function (d) { return d[1]; });
  duCot_(sh, labels.length);
  sh.getRange(1, 1, 1, labels.length).setValues([labels]).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange(1, 1, sh.getMaxRows(), labels.length).setNumberFormat('@');
  if (name === 'KetQuaLuyenTap') applyResultFormats_(sh, name);
  return sh;
}

function labelOf_(name, key) { return SCHEMA[name].filter(function (d) { return d[0] === key; })[0][1]; }

/* ---------- đọc trang tính: MEMO_ (trong 1 request) → đệm CacheService (60 s) → Sheet ----------
 * Quy tắc an toàn (đặc tả Pha 1):
 *  - Đọc: (1) đọc thế hệ gen = tbgen_<tên> TRƯỚC; (2) đọc các mảnh tb_<tên>_<gen>_*; trượt thì (3) đọc Sheet
 *    và (4) cất dưới CHÍNH gen đã đọc ở bước 1 → dữ liệu cũ không thể nằm dưới thế hệ mới.
 *  - Ghi: luôn trong withLock_, đọc lại bằng readTable_(…, {fresh:true}), kiểm ô khóa của hàng trước khi ghi,
 *    ghi xong flush() rồi đặt thế hệ mới (afterWrite_).
 */
var MEMO_ = {};

function readTable_(name, opts) {
  var fresh = !!(opts && opts.fresh);
  if (!fresh && MEMO_[name]) return copyRows_(MEMO_[name]);
  var cache = fresh ? null : scriptCache_();
  var gen = null;
  if (cache) {
    gen = readGen_(cache, name);
    var hit = gen ? readCachedTable_(cache, name, gen) : null;
    if (hit) { MEMO_[name] = hit; return copyRows_(hit); }
  }
  var rows = readSheet_(name);
  if (cache && gen) writeCachedTable_(cache, name, gen, rows);
  MEMO_[name] = rows;
  return copyRows_(rows);
}

function copyRows_(rows) { return rows.map(function (o) { return Object.assign({}, o); }); }

function readSheet_(name) {
  if (OPTIONAL_SHEETS.indexOf(name) >= 0 && !ss_().getSheetByName(name)) return []; // Sheet cũ chưa có trang này: đọc = rỗng
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  if (!values.length) return [];
  var header = values[0].map(String);
  var defs = SCHEMA[name];
  var idx = defs.map(function (d) { return header.indexOf(d[1]); });
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (row.every(function (v) { return v === '' || v === null; })) continue;
    var o = { _row: r + 1 };
    defs.forEach(function (d, i) { o[d[0]] = idx[i] >= 0 ? cell_(row[idx[i]]) : ''; });
    rows.push(o);
  }
  return rows;
}

function scriptCache_() {
  try { return CacheService.getScriptCache(); } catch (e) { return null; }
}

/** Thế hệ mới: thời điểm + số ngẫu nhiên (không đếm từ 0, nên không trùng thế hệ cũ khi khóa bị xóa sớm). */
function newGen_() {
  return Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
}

function readGen_(cache, name) {
  try {
    var g = cache.get('tbgen_' + name);
    if (!g) { g = newGen_(); cache.put('tbgen_' + name, g, GEN_SECONDS); }
    return g;
  } catch (e) { return null; }
}

function bumpGen_(name) {
  var cache = scriptCache_();
  if (!cache) return;
  try { cache.put('tbgen_' + name, newGen_(), GEN_SECONDS); } catch (e) { /* bỏ qua: đệm hết hạn sau CACHE_SECONDS */ }
}

function bumpAllGens_() { Object.keys(SCHEMA).forEach(bumpGen_); }

function tableKey_(name, gen) { return 'tb_' + name + '_' + gen; }

/**
 * Đọc một giá trị lớn đã cất thành nhiều mảnh (khóa đầu = "số mảnh:độ dài chuỗi").
 * Thiếu mảnh hoặc độ dài ghép không khớp (hai lần cất xen nhau) → null (trượt đệm).
 */
function cacheGetChunked_(cache, head) {
  var got = cache.getAll([head, head + '_0']);
  var meta = String(got[head] || '').split(':');
  var n = parseInt(meta[0], 10), len = parseInt(meta[1], 10);
  if (!(n > 0) || !(len >= 0) || got[head + '_0'] == null) return null;
  var parts = [got[head + '_0']];
  if (n > 1) {
    var keys = [];
    for (var i = 1; i < n; i++) keys.push(head + '_' + i);
    var more = cache.getAll(keys);
    for (var j = 0; j < keys.length; j++) {
      if (more[keys[j]] == null) return null; // thiếu một mảnh → coi như trượt đệm
      parts.push(more[keys[j]]);
    }
  }
  var json = parts.join('');
  return json.length === len ? json : null;
}

/** Cất chuỗi lớn thành các mảnh ≤ CACHE_CHUNK_BYTES; tổng vượt maxTotal byte thì không cất (trả false). */
function cachePutChunked_(cache, head, json, seconds, maxTotal) {
  var parts = splitByBytes_(json, CACHE_CHUNK_BYTES, maxTotal);
  if (!parts) return false;
  var put = {};
  parts.forEach(function (p, i) { put[head + '_' + i] = p; });
  put[head] = parts.length + ':' + json.length;
  cache.putAll(put, seconds);
  return true;
}

function readCachedTable_(cache, name, gen) {
  try {
    var json = cacheGetChunked_(cache, tableKey_(name, gen));
    if (json == null) return null;
    var obj = JSON.parse(json);
    var defs = SCHEMA[name];
    if (!obj || !obj.k || obj.k.join(',') !== defs.map(function (d) { return d[0]; }).join(',')) return null;
    return obj.r.map(function (arr) {
      var o = { _row: arr[0] };
      for (var c = 0; c < obj.k.length; c++) o[obj.k[c]] = arr[c + 1];
      return o;
    });
  } catch (e) { return null; }
}

function writeCachedTable_(cache, name, gen, rows) {
  try {
    var keys = SCHEMA[name].map(function (d) { return d[0]; });
    var json = JSON.stringify({ k: keys, r: rows.map(function (o) { return [o._row].concat(keys.map(function (k) { return o[k]; })); }) });
    return cachePutChunked_(cache, tableKey_(name, gen), json, CACHE_SECONDS, CACHE_MAX_BYTES); // quá lớn: không đệm, vẫn trả dữ liệu đúng
  } catch (e) { return false; }
}

/** Cắt chuỗi thành các mảnh có số byte UTF-8 ≤ max; tổng vượt total thì trả null. */
function splitByBytes_(s, max, total) {
  var out = [], start = 0, bytes = 0, all = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    var b = c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xD800 && c <= 0xDBFF) ? 4 : (c >= 0xDC00 && c <= 0xDFFF) ? 0 : 3;
    all += b;
    if (all > total) return null;
    if (bytes + b > max) { out.push(s.slice(start, i)); start = i; bytes = 0; }
    bytes += b;
  }
  out.push(s.slice(start));
  return out;
}

/** Sửa tay trên Google Sheet → đặt thế hệ mới cho trang tính đó (chèn/xóa/sắp xếp hàng không gọi onEdit: trễ ≤ CACHE_SECONDS). */
function onEdit(e) {
  try {
    var name = e && e.range && e.range.getSheet().getName();
    if (name && SCHEMA[name]) bumpGen_(name);
  } catch (err) { /* không làm phiền người đang sửa Sheet */ }
}

function cell_(v) {
  if (v instanceof Date) {
    if (Utilities.formatDate(v, TZ, 'HH:mm:ss') === '00:00:00') return Utilities.formatDate(v, TZ, 'dd/MM/yyyy');
    return v.toISOString();
  }
  if (typeof v === 'string') return v.trim();
  return v;
}

/** Trang tính mới chỉ có 26 cột (A–Z): thêm cột trước khi ghi quá cột cuối, nếu không Apps Script báo lỗi "ngoài kích thước trang tính". */
function duCot_(sh, n) { var co = sh.getMaxColumns(); if (co < n) sh.insertColumnsAfter(co, n - co); }

function headerOf_(sh) {
  var header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var defs = SCHEMA[sh.getName()];
  if (defs) {
    var missing = defs.map(function (d) { return d[1]; }).filter(function (l) { return header.indexOf(l) < 0; });
    if (missing.length) {
      duCot_(sh, header.length + missing.length);
      sh.getRange(1, header.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff');
      header = header.concat(missing);
    }
  }
  return header;
}

function safe_(v) {
  if (typeof v === 'string' && /^[=+]/.test(v)) return "'" + v;
  return v === undefined || v === null ? '' : v;
}

function rowFromObj_(name, header, obj, cur) {
  var defs = SCHEMA[name];
  return header.map(function (label, i) {
    var d = defs.filter(function (x) { return x[1] === label; })[0];
    if (d && obj[d[0]] !== undefined) return safe_(obj[d[0]]);
    return cur ? cur[i] : '';
  });
}

function appendRows_(name, objs) {
  if (!objs || !objs.length) return;
  var sh = sheet_(name);
  var header = headerOf_(sh);
  var rows = objs.map(function (o) { return rowFromObj_(name, header, o); });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, header.length).setValues(rows);
  afterWrite_(name);
}

/**
 * Sửa một hàng. keyField/keyValue: ô khóa mong đợi ở hàng đó (Mã HS / Mã đề / Mã bài / Khóa).
 * Ô khóa không khớp (có người chèn/xóa hàng) thì đọc lại cả bảng để tìm đúng hàng; vẫn không thấy thì báo lỗi, không ghi.
 */
function updateRow_(name, rowNum, obj, keyField, keyValue) {
  var sh = sheet_(name);
  var header = headerOf_(sh);
  rowNum = verifyRow_(sh, name, header, rowNum, keyField, keyValue);
  var cur = sh.getRange(rowNum, 1, 1, header.length).getValues()[0];
  sh.getRange(rowNum, 1, 1, header.length).setValues([rowFromObj_(name, header, obj, cur)]);
  afterWrite_(name);
}

function deleteRows_(name, rowNums, keyField, keyValues) {
  var sh = sheet_(name);
  var header = headerOf_(sh);
  var rows = rowNums.map(function (r, i) { return verifyRow_(sh, name, header, r, keyField, keyValues[i]); });
  rows.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  afterWrite_(name);
}

function verifyRow_(sh, name, header, rowNum, keyField, keyValue) {
  if (!keyField) throw new Error('Thiếu ô khóa khi ghi trang tính "' + name + '".');
  var col = header.indexOf(labelOf_(name, keyField)) + 1;
  if (col < 1) throw new Error('Trang tính "' + name + '" thiếu cột "' + labelOf_(name, keyField) + '".');
  var want = str_(keyValue);
  if (want && rowNum >= 2 && rowNum <= sh.getLastRow() && str_(cell_(sh.getRange(rowNum, col).getValues()[0][0])) === want) return rowNum;
  var hit = readTable_(name, { fresh: true }).filter(function (r) { return str_(r[keyField]) === want; });
  if (!want || hit.length !== 1) throw new Error('Dữ liệu trang tính "' + name + '" vừa thay đổi, không xác định được dòng cần ghi. Hãy tải lại trang rồi thử lại.');
  return hit[0]._row;
}

/** Sau mỗi lần ghi (trong khóa): đẩy dữ liệu xuống Sheet rồi đặt thế hệ đệm mới. */
function afterWrite_(name) {
  try { SpreadsheetApp.flush(); } catch (e) { /* bỏ qua */ }
  delete MEMO_[name];
  Object.keys(MEMO_).forEach(function (k) { if (k === '__si_' + name || k.indexOf('__rw_' + name + '\u0001') === 0) delete MEMO_[k]; });
  bumpGen_(name);
}

function replaceQuestions_(examId, newRows) {
  var sh = sheet_('CauHoi');
  var header = headerOf_(sh);
  var col = header.indexOf(labelOf_('CauHoi', 'examId'));
  var values = sh.getDataRange().getValues();
  var keep = values.slice(1).filter(function (r) { return String(r[col]).trim() !== examId && r.some(function (v) { return v !== ''; }); });
  var add = newRows.map(function (o) { return rowFromObj_('CauHoi', header, o); });
  var all = keep.concat(add);
  var oldCount = values.length - 1;
  if (oldCount > 0) sh.getRange(2, 1, oldCount, header.length).clearContent();
  if (all.length) sh.getRange(2, 1, all.length, header.length).setValues(all);
  afterWrite_('CauHoi');
}

function withLock_(fn, ms) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(ms || 20000); } catch (eK) { var eB = new Error(eK && eK.message || 'Máy chủ đang bận, em thử lại nhé.'); eB.khoaBan = true; throw eB; } // Pha 18 (soát G-3)
  MEMO_.__khoa = (MEMO_.__khoa || 0) + 1; // Pha 17 (soát G-4): đánh dấu đang trong khóa
  try { return fn(); } finally { MEMO_.__khoa = Math.max(0, (MEMO_.__khoa || 1) - 1); lock.releaseLock(); }
}

function getSetting_(k) {
  var r = readTable_('CaiDat').filter(function (x) { return x.khoa === k; })[0];
  return r ? String(r.giaTri) : '';
}

function activeStudents_() { return readTable_('HocSinh').filter(function (s) { return s.trangThai !== 'KHOA' && s.id; }); }

function findStudent_(id) { return readTable_('HocSinh').filter(function (s) { return s.id === id; })[0] || null; }

function findExam_(id) { return readTable_('DeThi').filter(function (e) { return e.id === id; })[0] || null; }

function publicStudent_(s) { return { role: 'student', id: s.id, hoTen: s.hoTen, lop: s.lop, email: s.email || '' }; }

function nextStudentId_(all, offset) {
  var max = all.reduce(function (m, s) { var n = parseInt(String(s.id).replace(/\D/g, ''), 10); return isNaN(n) ? m : Math.max(m, n); }, 0);
  return 'HS' + ('000' + (max + 1 + offset)).slice(-4);
}

function examQuestions_(examId) {
  return readTable_('CauHoi').filter(function (q) { return q.examId === examId; })
    .map(function (q, i) { return normalizeQuestion_(q, i); })
    .sort(function (a, b) { return a.stt - b.stt; });
}

function countQuestions_() {
  var m = {};
  readTable_('CauHoi').forEach(function (q) { m[q.examId] = (m[q.examId] || 0) + 1; });
  return m;
}

function normalizeType_(t) {
  var s = plain_(t);
  if (s === 'DS' || s === 'DUNGSAI' || s === 'TF') return 'DS';
  if (s === 'TL' || s === 'TLN' || s === 'TRALOINGAN' || s === 'SHORT') return 'TL';
  return 'TN';
}

function normalizeQuestion_(q, i) {
  var loai = normalizeType_(q.loai);
  var out = {
    examId: str_(q.examId), stt: num_(q.stt) || i + 1, phan: num_(q.phan) || (loai === 'TN' ? 1 : loai === 'DS' ? 2 : 3), loai: loai,
    noiDung: String(q.noiDung == null ? '' : q.noiDung), hinhAnh: str_(q.hinhAnh),
    A: String(q.A == null ? '' : q.A), B: String(q.B == null ? '' : q.B), C: String(q.C == null ? '' : q.C), D: String(q.D == null ? '' : q.D),
    dapAn: str_(q.dapAn), diem: num_(String(q.diem || '').replace(',', '.')) || defaultPoint_(loai), saiSo: str_(q.saiSo),
    chuDe: str_(q.chuDe), mucDo: normalizeLevel_(q.mucDo), loiGiai: String(q.loiGiai == null ? '' : q.loiGiai),
    maKho: str_(q.maKho), chuong: str_(q.chuong), bai: str_(q.bai), mucDoY: str_(q.mucDoY), nguon: str_(q.nguon)
  };
  if (loai === 'DS') out.dapAn = normTF_(out.dapAn).replace(/[_\-]/g, '');
  if (loai === 'TN') out.dapAn = out.dapAn.toUpperCase();
  return out;
}

function normalizeLevel_(m) {
  var s = plain_(m);
  if (s === 'NB' || s === 'NHANBIET') return 'NB';
  if (s === 'TH' || s === 'THONGHIEU') return 'TH';
  if (s === 'VD' || s === 'VANDUNG') return 'VD';
  if (s === 'VDC' || s === 'VANDUNGCAO') return 'VDC';
  return s;
}

function validateQuestion_(q, i) {
  var n = 'Câu ' + (i + 1) + (str_(q.maKho) ? ' (' + str_(q.maKho) + ')' : '') + ': ';
  var loai = normalizeType_(q.loai);
  if (num_(q.phan) > 3 || /^(TU|TULUAN)$/.test(plain_(q.loai))) throw new Error(n + 'câu tự luận (Phần IV) chưa hỗ trợ chấm, hãy bỏ câu này khỏi đề.');
  if (!String(q.noiDung || '').trim() && !String(q.hinhAnh || '').trim()) throw new Error(n + 'chưa có nội dung.');
  if (loai === 'TN') {
    if (['A', 'B', 'C', 'D'].indexOf(String(q.dapAn || '').toUpperCase().trim()) < 0) throw new Error(n + 'đáp án phải là A, B, C hoặc D.');
    if (!['A', 'B', 'C', 'D'].every(function (k) { return String(q[k] || '').trim(); })) throw new Error(n + 'cần đủ 4 phương án A, B, C, D.');
  }
  if (loai === 'DS') {
    if (normTF_(q.dapAn).replace(/[_\-]/g, '').length !== 4) throw new Error(n + 'đáp án Đúng/Sai phải gồm 4 kí tự Đ/S, ví dụ ĐSĐS.');
    if (!['A', 'B', 'C', 'D'].every(function (k) { return String(q[k] || '').trim(); })) throw new Error(n + 'cần đủ 4 ý a, b, c, d.');
  }
  if (loai === 'TL' && !String(q.dapAn || '').trim()) throw new Error(n + 'chưa có đáp án.');
}

function examOut_(e) {
  return {
    id: e.id, tieuDe: e.tieuDe, lop: e.lop, moTa: e.moTa, thoiGian: num_(e.thoiGian), trangThai: e.trangThai || 'NHAP',
    batDau: e.batDau, ketThuc: e.ketThuc, soLanLam: num_(e.soLanLam), hienLoiGiai: e.hienLoiGiai || 'NGAY',
    tronCau: yes_(e.tronCau), tronPA: yes_(e.tronPA), ngayTao: e.ngayTao, capNhat: e.capNhat,
    loaiDe: loaiDe_(e) // Pha 15
  };
}

function examVisibleTo_(e, st) {
  if (!e.id || e.trangThai === 'NHAP' || !e.trangThai) return false;
  var lops = String(e.lop || '').split(/[,;]+/).map(function (x) { return x.trim().toUpperCase(); }).filter(String);
  return !lops.length || lops.indexOf(String(st.lop).toUpperCase()) >= 0;
}

function examStatus_(e) {
  if (e.trangThai === 'NHAP') return { open: false, text: 'Bản nháp' };
  if (e.trangThai === 'DONG') return { open: false, text: 'Đã đóng' };
  var now = Date.now();
  var s = parseDate_(e.batDau), t = parseDate_(e.ketThuc);
  if (s && now < s.getTime()) return { open: false, text: 'Chưa mở' };
  if (t && now > t.getTime()) return { open: false, text: 'Đã hết hạn' };
  return { open: true, text: 'Đang mở' };
}

function canReveal_(e) {
  if (e.hienLoiGiai === 'KHONG') return false;
  if (e.hienLoiGiai === 'SAU_HAN') return !examStatus_(e).open;
  return true;
}

function shuffleWithinParts_(qs) {
  var parts = {};
  qs.forEach(function (q) { (parts[q.phan] = parts[q.phan] || []).push(q); });
  var out = [];
  Object.keys(parts).sort().forEach(function (p) {
    var a = parts[p].slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    out = out.concat(a);
  });
  return out;
}

function resultSummary_(r) {
  return {
    id: r.id, nopLuc: r.nopLuc, hoTen: r.hoTen, lop: r.lop, studentId: r.studentId, examId: r.examId, tieuDe: r.tieuDe,
    diem: num_(r.diem), mucTieu: r.mucTieu === '' || r.mucTieu == null ? null : num_(r.mucTieu), diemGoc: num_(r.diemGoc), diemToiDa: num_(r.diemToiDa), soCauDung: num_(r.soCauDung), tongCau: num_(r.tongCau),
    thoiGianLam: r.thoiGianLam, thoiGianGiay: num_(r.thoiGianGiay), ghiChu: r.ghiChu
  };
}

/** Pha 9: số lần rời trang của một bài — CHỈ đưa vào phản hồi cho giáo viên. */
function leaveOut_(r) {
  return { roiTrang: r.roiTrang === '' || r.roiTrang == null ? null : num_(r.roiTrang), roiTrangGiay: num_(r.roiTrangGiay) };
}

/* ---------- định dạng ---------- */

/** Bỏ dấu tiếng Việt, viết hoa, chỉ giữ chữ cái A–Z */
function plain_(v) {
  return String(v == null ? '' : v).replace(/[đĐ]/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
}
function str_(v) { return v == null ? '' : String(v).trim(); }
function low_(v) { return str_(v).toLowerCase(); }
function num_(v) { var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
function yes_(v) { return ['CO', 'CÓ', 'TRUE', 'YES', '1', 'X'].indexOf(String(v).trim().toUpperCase()) >= 0 || v === true; }
function round2_(n) { return Math.round(n * 100) / 100; }
function avg_(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; }
function pad2_(n) { return ('0' + String(n)).slice(-2); }
function nowIso_() { return new Date().toISOString(); }
function fmtNum_(n) { return String(round2_(num_(n))).replace('.', ','); }
function fmtDateTime_(d) { return Utilities.formatDate(d, TZ, 'dd/MM/yyyy HH:mm:ss'); }
function fmtDuration_(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ' phút ' + pad2_(sec % 60) + ' giây'; }
function parseJson_(s, d) { try { return JSON.parse(s); } catch (e) { return d; } }
function sortVi_(a, b) { return String(a).localeCompare(String(b), 'vi'); }
function firstNameKey_(name) { var p = String(name).trim().split(/\s+/); return p[p.length - 1] + ' ' + name; }
function shortName_(name) {
  var p = String(name).trim().split(/\s+/);
  if (p.length < 2) return name;
  return p[0] + ' ' + p.slice(1, -1).map(function (x) { return x.charAt(0) + '.'; }).join(' ') + (p.length > 2 ? ' ' : '') + p[p.length - 1];
}
function randomPassword_() {
  var c = 'abcdefghjkmnpqrstuvwxyz23456789';
  var s = '';
  for (var i = 0; i < 10; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}

function normalizeDob_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'dd/MM/yyyy');
  var s = str_(v);
  if (!s) return '';
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return pad2_(m[3]) + '/' + pad2_(m[2]) + '/' + m[1];
  m = s.match(/^(\d{1,2})\D+(\d{1,2})\D+(\d{2,4})$/);
  if (m) {
    var d = +m[1], mo = +m[2];
    if (d < 1 || d > 31 || mo < 1 || mo > 12) return '';
    var y = m[3].length === 2 ? '20' + m[3] : m[3];
    return pad2_(d) + '/' + pad2_(mo) + '/' + y;
  }
  m = s.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (m) return m[1] + '/' + m[2] + '/' + m[3];
  return '';
}

function parseDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  var s = String(v).trim();
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    // giờ Việt Nam (UTC+7)
    return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 7, +m[5] || 0, +m[6] || 0));
  }
  var d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/* =====================================================================
 *  THÀNH TÍCH — XP VÀ NHÂN VẬT ĐỒNG HÀNH (Pha 10, docs/spec/pha-10-xp-nhan-vat.md)
 *  XP không bao giờ cộng vào điểm thật. Mọi lỗi khi tính XP được bỏ qua, không làm hỏng việc nộp bài.
 *  XP luôn được tính (kể cả khi CHO_THANH_TICH = KHONG); công tắc chỉ quyết định học sinh có thấy hay không.
 * ===================================================================== */
var XP_CAP = [0, 150, 390, 810, 1410, 2190, 3300, 4800, 6990, 10000]; // XP để ĐẠT cấp 1…10 (trùng assets/js/nhan-vat.js)
var XP_HUONG = ['tinhTu', 'tuTien', 'phiHanhGia', 'luongTu', 'nangLuong', 'tocDo', 'meo'];
var XP_LUAT = { NOP: 20, DUNG: 1, MUC_TIEU: 15, LUYEN: 10, KHAC_PHUC: 5, GHI_CHU: 2, NV: 10, NV_DU: 15, GIANG: 10, PHONG: 10 }; // NV, NV_DU: Pha 11; GIANG, PHONG: Pha 16
var XP_GIOI_HAN = { LUYEN: 5, KHAC_PHUC: 20, GHI_CHU: 20 }; // số lần tối đa mỗi ngày
var XP_LUOT_DE = 2;              // chỉ lượt 1 và 2 của mỗi đề thi được XP
var XP_TRAN_MAC_DINH = 250;      // XP_TOI_DA_NGAY trống / không hợp lệ
var XP_GHI_CHU_MIN = 10;         // ghi chú ≥ 10 ký tự (bỏ khoảng trắng) mới tính
var XP_GHI_CHU_TU = 3;           // …và ≥ 3 từ khác nhau (giáo viên duyệt 10/12/2026: chặn ghi chú rác "aaaa")
var CHUOI_BUA_CAU = 0.8, CHUOI_BUA_GIO = 0.5; // Pha 12 (thầy chốt 10/12): bài luyện đúng < 1/3 chỉ tính ngày học khi làm ≥ 80% số câu và ở lại ≥ 1/2 thời gian
var XP_TI_LE_DUNG = 3;           // +NOP / +LUYEN chỉ khi đúng ≥ 1/3 số câu (giáo viên duyệt 10/12/2026)
var XP_MUC_TIEU_SAN = 5;         // chưa có bài thi nào: mục tiêu ≥ 5 mới được +15
var XP_MAU = { '': 0, do: 0, vang: 1, xanh: 2 };
var XP_OFF = 'Mục Thành tích đang tắt.';

function thanhTichOn_() { return yes_(getSetting_('CHO_THANH_TICH')); }
function xpTran_() {
  var v = str_(getSetting_('XP_TOI_DA_NGAY'));
  var n = /^\d+$/.test(v) ? +v : 0;
  return n > 0 ? Math.max(50, Math.min(1000, n)) : XP_TRAN_MAC_DINH; // soát Pha 10 G-5: giữ trong 50–1000 như trang quản trị
}
/** Cấp 1…10 theo tổng XP. */
function xpLevel_(xp) {
  var k = 1;
  for (var i = 1; i < XP_CAP.length; i++) if (xp >= XP_CAP[i]) k = i + 1;
  return k;
}
/** Ngày thứ Hai đầu tuần (giờ VN) của thời điểm t, dạng yyyy-MM-dd. */
function xpWeek_(t) {
  var d = dayOf_(t).split('-').map(Number);
  var u = new Date(Date.UTC(d[0], d[1] - 1, d[2]));
  u.setUTCDate(u.getUTCDate() - (u.getUTCDay() + 6) % 7);
  return u.toISOString().slice(0, 10);
}
function xpPrevWeek_(w) {
  var d = w.split('-').map(Number);
  var u = new Date(Date.UTC(d[0], d[1] - 1, d[2] - 7));
  return u.toISOString().slice(0, 10);
}

/** Trạng thái XP của một hàng ThanhTich (có thể rỗng), đã đặt lại bộ đếm ngày/tuần theo thời điểm `now`. */
function xpState_(row, now) {
  row = row || {};
  var day = dayOf_(now), wk = xpWeek_(now);
  var s = {
    nhanVat: XP_HUONG.indexOf(str_(row.nhanVat)) >= 0 ? str_(row.nhanVat) : '',
    xp: Math.max(0, Math.round(num_(row.xp))), ngay: str_(row.ngay), xpNgay: num_(row.xpNgay),
    dem: parseJson_(row.demNgay, {}) || {}, tuan: str_(row.tuan), xpTuan: num_(row.xpTuan), xpTuanTruoc: num_(row.xpTuanTruoc),
    nv: nvParse_(row.nhiemVu), // Pha 11
    ch: chuoiParse_(row), // Pha 12
    tn: nhomTn_(row, now), // Pha 13: đếm tuần cho mục tiêu nhóm
    hh: hhParse_(row.huyHieu), // Pha 14
    tt: tcParse_(row.thuThach) // Pha 19
  };
  s.cl = clParse_(row.thangHoc, s.ch); // Pha 23: gộp luôn lichHoc nên dữ liệu trước 1.24.0 tự chuyển sang
  if (s.ngay !== day) { s.ngay = day; s.xpNgay = 0; s.dem = {}; }
  if (s.tuan !== wk) {
    s.xpTuanTruoc = s.tuan && s.tuan === xpPrevWeek_(wk) ? s.xpTuan : 0;
    s.xpTuan = 0;
    s.tuan = wk;
  }
  return s;
}
function xpRowOf_(sid, fresh) {
  return readTable_('ThanhTich', fresh ? { fresh: true } : null).filter(function (r) { return str_(r.studentId) === sid; })[0] || null;
}
function xpSave_(sid, row, s, now) {
  var obj = {
    studentId: sid, nhanVat: s.nhanVat, xp: s.xp, ngay: s.ngay, xpNgay: s.xpNgay, demNgay: JSON.stringify(s.dem),
    tuan: s.tuan, xpTuan: s.xpTuan, xpTuanTruoc: s.xpTuanTruoc, capNhat: fmtDateTime_(new Date(now))
  };
  if (s.nv) obj.nhiemVu = JSON.stringify(s.nv);
  if (s.ch && (s.ch.ngayHoc || s.ch.tuanThe || (row && str_(row.ngayHoc)))) { // Pha 12: chưa có gì để ghi thì không thêm cột
    obj.chuoi = s.ch.so; obj.chuoiMax = s.ch.max; obj.ngayHoc = s.ch.ngayHoc; obj.lichHoc = JSON.stringify(s.ch.lich);
    obj.theGiu = s.ch.the; obj.tuanThe = s.ch.tuanThe; obj.chuoiMat = s.ch.mat ? JSON.stringify(s.ch.mat) : '';
  }
  if (s.clDoi && s.cl) obj.thangHoc = clGon_(s.cl); // Pha 23
  if (s.tn && (nhomTnCo_(s.tn) || (row && str_(row.tuanNhom)))) obj.tuanNhom = JSON.stringify(s.tn); // Pha 13
  if (s.hhDoi && s.hh) obj.huyHieu = JSON.stringify(s.hh); // Pha 14: chỉ ghi khi đổi
  if (s.tdDoi && s.td) obj.nenTen = JSON.stringify(s.td.an ? { mo: s.td.mo, chon: s.td.chon, an: 1 } : { mo: s.td.mo, chon: s.td.chon }); // Pha 17
  if (s.ttDoi && s.tt) obj.thuThach = JSON.stringify(s.tt, function (k, v) { return k === 'xem' && v && !Object.keys(v).length ? undefined : v; }); // Pha 19
  if (row) updateRow_('ThanhTich', row._row, obj, 'studentId', sid);
  else appendRows_('ThanhTich', [obj]);
}

/**
 * Cộng XP cho các sự kiện [{ma, nguon, so?}] (so = số lần, mặc định 1; XP = XP_LUAT[ma] × so).
 * opts.once: khóa chống cộng hai lần (vd. mã lượt làm bài); opts.after(got): chạy trong khóa với các sự kiện đã cộng.
 * Trả { cong:[{ma,xp,so}], tong, truoc, sau, homNay, chamTran, hetLuot:[ma] } hoặc null nếu có lỗi (đã bỏ qua).
 */
function xpAward_(st, evs, now, opts) {
  opts = opts || {};
  try {
    return withLock_(function () {
      var cache = opts.once ? scriptCache_() : null;
      var onceKey = opts.once ? 'xpo_' + opts.once : '';
      var dup = !!(cache && cache.get(onceKey));
      if (dup) evs = [];
      // soát Pha 10 N-1: kiểm lại điều kiện trong khóa (hai lần lưu chồng nhau của cùng một câu không cùng được thưởng)
      if (opts.filter && (evs || []).length) evs = opts.filter(evs);
      var row = xpRowOf_(st.id, true);
      var s = xpState_(row, now);
      var tran = xpTran_(), truoc = s.xp;
      var cong = {}, order = [], logs = [], got = [], hetLuot = {}, chamTran = false, passed = [];
      var nvNgay = function () { return num_(s.dem._nvxp) || 0; }; // Pha 11 (Q1): XP nhiệm vụ không chiếm trần ngày
      (evs || []).forEach(function (e) {
        var per = e.xp != null ? Math.max(0, Math.round(num_(e.xp))) : XP_LUAT[e.ma]; // Pha 16: XP giảng do giáo viên đặt
        var so = Math.max(0, Math.round(e.so == null ? 1 : e.so));
        if (!per || !so) return;
        var lim = e.lim != null ? e.lim : XP_GIOI_HAN[e.ma]; // Pha 16: giới hạn giảng/ngày tính theo cài đặt
        if (lim || e.lim === 0) { // Pha 16 (G-1): e.lim = 0 nghĩa là hết lượt, không phải không giới hạn
          var con = Math.max(0, lim - (num_(s.dem[e.ma]) || 0));
          if (so > con) { so = con; hetLuot[e.ma] = 1; }
          if (!so) return;
          s.dem[e.ma] = (num_(s.dem[e.ma]) || 0) + so;
        }
        passed.push(e); // Pha 11: đã qua giới hạn từng loại → đếm nhiệm vụ (kể cả khi chạm trần)
        var want = per * so, xp = Math.min(want, Math.max(0, tran - (s.xpNgay - nvNgay())));
        if (xp < want) chamTran = true;
        if (xp <= 0) return;
        s.xp += xp; s.xpNgay += xp; s.xpTuan += xp;
        if (!cong[e.ma]) { cong[e.ma] = { ma: e.ma, xp: 0, so: 0 }; order.push(e.ma); }
        cong[e.ma].xp += xp; cong[e.ma].so += so;
        got.push(e);
        logs.push({ luc: fmtDateTime_(new Date(now)), studentId: st.id, ma: e.ma, nguon: str_(e.nguon), xp: xp, ghiChu: xp < want ? 'chạm trần ngày' : '' });
      });
      var nvRes = null;
      try { nvRes = nvTick_(s, dup ? passed : passed.concat(opts.nvThem || []), now); } catch (eNv) { nvRes = null; try { console.error('nvTick_: ' + (eNv && eNv.message || eNv)); } catch (x) { /* bỏ qua */ } }
      if (nvRes) nvRes.thuong.forEach(function (e) {
        var xp = e.xp != null ? e.xp : XP_LUAT[e.ma]; // Pha 18: xong hết nhiệm vụ nước rút +25
        s.xp += xp; s.xpNgay += xp; s.xpTuan += xp; s.dem._nvxp = nvNgay() + xp;
        if (!cong[e.ma]) { cong[e.ma] = { ma: e.ma, xp: 0, so: 0 }; order.push(e.ma); }
        cong[e.ma].xp += xp; cong[e.ma].so += 1;
        logs.push({ luc: fmtDateTime_(new Date(now)), studentId: st.id, ma: e.ma, nguon: e.nguon, xp: xp, ghiChu: '' });
      });
      var chRes = null; // Pha 12: ngày học (bài nộp nghiêm túc) → chuỗi, trong cùng khóa và cùng lần ghi
      var hhTruoc = null; // Pha 14: trạng thái chuỗi trước ngày học này (Người về từ cõi xa, Người gác lửa)
      if (opts.hoc && !dup) { try { hhTruoc = { ngayHoc: s.ch.ngayHoc, cuoi: chuoiState_(s.ch, now).trangThai === 'cuoi' }; } catch (eT) { hhTruoc = null; } }
      if (opts.hoc) {
        try { chRes = chuoiHoc_(s, now); } catch (eCh) { chRes = null; try { console.error('chuoiHoc_: ' + (eCh && eCh.message || eCh)); } catch (x) { /* bỏ qua */ } }
      }
      if (chRes && chRes.moi) { try { clHoc_(s, now); } catch (eCl) { s.clDoi = false; try { console.error('clHoc_: ' + (eCl && eCl.message || eCl)); } catch (x) { /* bỏ qua */ } } } // Pha 23
      try { chuoiMoc_(); } catch (eMoc) { /* soát N-2: Properties lỗi không làm mất XP của bài */ }
      var nhRes = null; // Pha 13: đếm tuần nhóm + thưởng mục tiêu tuần (lỗi không làm mất XP của bài)
      try { nhRes = nhomDem_(st.id, s, passed, opts, chRes, now, dup); } catch (eNh) { nhRes = null; try { console.error('nhomDem_: ' + (eNh && eNh.message || eNh)); } catch (x) { /* bỏ qua */ } }
      if (nhRes) nhRes.thuong.forEach(function (x) {
        if (!cong.NHOM_TUAN) { cong.NHOM_TUAN = { ma: 'NHOM_TUAN', xp: 0, so: 0 }; order.push('NHOM_TUAN'); }
        cong.NHOM_TUAN.xp += x.xp; cong.NHOM_TUAN.so += 1;
        logs.push({ luc: fmtDateTime_(new Date(now)), studentId: st.id, ma: 'NHOM_TUAN', nguon: 'NHOM:' + x.gid + ':' + x.tuan, xp: x.xp, ghiChu: 'mục tiêu tuần ' + x.tong + '/' + x.muc });
      });
      var tcRes = null; // Pha 19: mốc tháng, góp cho thử thách lớp (lỗi không làm mất XP của bài)
      try { tcRes = tcDem_(st, s, passed, opts, chRes, now, dup); } catch (eTc) { tcRes = null; try { console.error('tcDem_: ' + (eTc && eTc.message || eTc)); } catch (x) { /* bỏ qua */ } }
      if (tcRes) tcRes.thuong.forEach(function (x) {
        if (!cong[x.ma]) { cong[x.ma] = { ma: x.ma, xp: 0, so: 0 }; order.push(x.ma); }
        cong[x.ma].xp += x.xp; cong[x.ma].so += 1;
        logs.push(tcLog_(st.id, x, now));
      });
      var hhRes = null; // Pha 14: huy hiệu, cùng khóa và cùng lần ghi (lỗi không làm mất XP của bài)
      try {
        hhRes = hhXet_(st, s, { now: now, row: row, bai: dup ? null : opts.hh || null, boQua: opts.hh && opts.hh.rid, chRes: chRes, nvRes: nvRes, truoc: hhTruoc,
          nrTT: dup ? null : opts.nrTT || null, nb: dup ? null : opts.hhNb || null, soTay: opts.hhSoTay ? nbRows_(st) : null, quenmat: !dup && !!opts.hhQuen, tinhLai: opts.hhTinhLai });
      } catch (eHh) { hhRes = null; s.hhDoi = false; try { console.error('hhXet_: ' + (eHh && eHh.message || eHh)); } catch (x) { /* bỏ qua */ } }
      var tdRes = null; // Pha 17: Bứt phá (+1 thẻ giữ lửa, mở nền tên), cùng khóa và cùng lần ghi
      if (opts.td && !dup) { try { tdRes = tdButPhaGhi_(st, s, row, opts.td, now); } catch (eTd) { tdRes = null; s.tdDoi = false; try { console.error('tdButPhaGhi_: ' + (eTd && eTd.message || eTd)); } catch (x) { /* bỏ qua */ } } }
      var dirty = tdRes || (tcRes && tcRes.doi) || (hhRes && hhRes.doi) || (nhRes && nhRes.doi) || (chRes && chRes.moi) || logs.length || (nvRes && nvRes.doi) || !row || str_(row.ngay) !== s.ngay || str_(row.tuan) !== s.tuan || str_(row.demNgay) !== JSON.stringify(s.dem);
      if (dirty && (logs.length || (evs || []).length || (nvRes && nvRes.doi) || (chRes && chRes.moi) || (nhRes && nhRes.doi) || (hhRes && hhRes.doi) || (tcRes && tcRes.doi) || tdRes)) xpSave_(st.id, row, s, now);
      if (logs.length) appendRows_('NhatKyXP', logs);
      // soát Pha 11 N-4: đánh dấu Sổ tay cả khi chạm trần (0 XP) — câu đã đếm không được đếm lại hôm sau
      if (passed.length && opts.after) opts.after(passed);
      if (cache && (evs || []).length) cache.put(onceKey, '1', 21600);
      return {
        cong: order.map(function (k) { return cong[k]; }), tong: s.xp, truoc: truoc, sau: s.xp, homNay: s.xpNgay,
        tran: tran, chamTran: chamTran, hetLuot: Object.keys(hetLuot), nhanVat: s.nhanVat,
        nv: nvRes && nvRes.doi ? { ds: nvRes.ds, moiXong: nvRes.moiXong, du: nvRes.du, duMoi: nvRes.duMoi, luat: nvRes.luat } : null,
        chuoi: chRes,
        nhom: nhRes ? nhRes.view : null,
        huyHieu: hhRes && hhRes.moi.length ? hhRes.moi : null,
        td: tdRes,
        tt: tcRes ? tcRes.view : null
      };
    });
  } catch (e) {
    try { console.error('xpAward_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ }
    return null;
  }
}

/** Đã trả lời ≥ 1/2 số câu và dùng ≥ 1/3 thời gian? Trả '' nếu đủ, hoặc mã lý do. */
function xpSerious_(items, usedSec, durSec) {
  var n = items.length, done = items.filter(function (g) { return g.answered; }).length;
  if (!n || done * 2 < n) return 'IT_CAU';
  if (durSec > 0 && usedSec * 3 < durSec) return 'IT_GIO';
  return '';
}

/** Đúng ≥ 1/3 số câu? (chặn bấm bừa lấy XP nộp đề — khách hàng Pha 10) */
function xpDuDung_(items) {
  var n = items.length, c = items.filter(function (g) { return g.correct; }).length;
  return n > 0 && c * XP_TI_LE_DUNG >= n;
}
/** Đúng ít nhất 1 câu? Bài sai hết (đề thi hay bài luyện) không tính ngày học (thầy chốt 24/12/2026). */
function chuoiCoDung_(items) {
  return items.some(function (g) { return g.correct; });
}
/** Lời báo "chưa tính ngày học vì sai hết" — chỉ khi hôm nay em chưa có ngày học. luyen: bài luyện còn cần đủ câu, đủ phút. */
function chuoiSaiHet_(st, now, luyen) {
  try { return chuoiParse_(xpRowOf_(st.id)).lich[dayOf_(now)] === 'h' ? null : luyen || {}; } catch (e) { return null; }
}
/** Pha 12: bài luyện có tính ngày học không. '' = tính; 'SAI_HET' = không đúng câu nào; 'IT_DUNG_BUA' = nghiêm túc nhưng đúng < 1/3 và làm < 80% câu hoặc < 1/2 thời gian. */
function chuoiHocLuyen_(items, usedSec, durSec) {
  if (xpSerious_(items, usedSec, durSec)) return 'KHONG_NGHIEM_TUC';
  if (!chuoiCoDung_(items)) return 'SAI_HET';
  if (xpDuDung_(items)) return '';
  var n = items.length, done = items.filter(function (g) { return g.answered; }).length;
  if (done < n * CHUOI_BUA_CAU - 1e-9) return 'IT_DUNG_BUA';
  if (durSec > 0 && usedSec < durSec * CHUOI_BUA_GIO - 1e-9) return 'IT_DUNG_BUA';
  return '';
}
/** Số câu đúng tối thiểu để nhận XP nộp đề. */
function xpCanDung_(items) { return Math.ceil(items.length / XP_TI_LE_DUNG); }

/** Ghi chú đủ để thưởng: ≥ XP_GHI_CHU_MIN ký tự và ≥ XP_GHI_CHU_TU từ khác nhau. */
function xpGhiChuDu_(text) {
  var t = String(text || '');
  if (t.replace(/\s+/g, '').length < XP_GHI_CHU_MIN) return false;
  var seen = {}, n = 0;
  t.toLowerCase().split(/[\s.,;:!?…()\[\]{}"'“”‘’\-–—\/\\+=*<>|_~`^%#@&]+/).forEach(function (w) {
    if (w && !seen[w]) { seen[w] = 1; n++; }
  });
  return n >= XP_GHI_CHU_TU;
}

/** XP của một bài thi vừa ghi. prev = các bài thi TRƯỚC đó của em (mọi đề, theo thứ tự trang tính). */
function xpForExam_(st, e, a, graded, result, prev, now, qs) {
  var lyDo = xpSerious_(graded.items, result.thoiGianGiay, a.dur);
  var nghiemTuc = lyDo === '';
  var cungDe = prev.filter(function (r) { return r.examId === e.id; });
  var lanTruoc = cungDe.length;
  if (!lyDo && lanTruoc >= XP_LUOT_DE) lyDo = 'HET_LUOT_DE';
  var hocDu = lyDo === '' || lyDo === 'HET_LUOT_DE'; // Pha 12: lượt 3 trở đi vẫn là ngày học
  var hoc = hocDu && chuoiCoDung_(graded.items);
  var evs = [];
  var goal = a.goal == null ? null : num_(a.goal);
  var san = xpGoalFloor_(prev);
  var datMT = goal != null && num_(result.diem) >= goal - 1e-9;
  var mtThap = false, itDung = false;
  if (!lyDo) {
    if (xpDuDung_(graded.items)) evs.push({ ma: 'NOP', nguon: result.id }); else itDung = true;
    if (graded.correctCount) evs.push({ ma: 'DUNG', nguon: result.id, so: graded.correctCount });
    if (datMT) { if (goal >= san - 1e-9) evs.push({ ma: 'MUC_TIEU', nguon: result.id }); else mtThap = true; }
  }
  var qBy = {}; // Pha 14: bài cho huy hiệu
  (qs || []).forEach(function (q) { qBy[q.stt] = q; });
  var hhB = null;
  try {
    hhB = { rid: result.id, kind: 'thi', items: graded.items.map(function (g) { return hhCau_(g, qBy[g.stt]); }), serious: nghiemTuc, hetLuot: lanTruoc >= XP_LUOT_DE,
      diem: num_(result.diem), goal: goal, san: san, dur: num_(a.dur), used: num_(result.thoiGianGiay), roi: result.roiTrang === '' ? '' : num_(result.roiTrang),
      lanDau: cungDe.length ? num_(cungDe[0].diem) : null, t: now };
  } catch (eB) { hhB = null; }
  var td = null; // Pha 17: thưởng điểm cao (lỗi không ảnh hưởng XP của bài)
  try { td = tdLucNop_(st, e, result, prev, a.dur); } catch (eTd) { td = null; try { console.error('tdLucNop_: ' + (eTd && eTd.message || eTd)); } catch (x) { /* bỏ qua */ } }
  var out = xpAward_(st, evs, now, { once: 'a_' + a.aid, hoc: hoc, hh: hhB, td: td && td.butPha ? td : null });
  if (!out) return null;
  try { var tv = tdThuongView_(td, out.td); if (tv) out.thuong = tv; } catch (eTv) { /* bỏ qua */ }
  if (lyDo) out.lyDo = lyDo;
  else if (itDung) { out.lyDo = 'IT_DUNG'; out.canDung = xpCanDung_(graded.items); }
  if (mtThap) out.mucTieuSan = san;
  if (hocDu && !hoc) out.chuoiSai = chuoiSaiHet_(st, now);
  // TIEN_BO: điểm cao hơn bài thi trước của em (đặc tả §3; soát Pha 10 G-6)
  var truocDo = prev.length ? num_(prev[prev.length - 1].diem) : null;
  // mục tiêu thấp hơn mức Q2 thì không dùng câu "đạt mục tiêu" (khách hàng Pha 10: mèo nói "XP về túi" mà không có +15)
  out.tinhHuong = datMT && !mtThap ? 'DAT_MUC_TIEU' : truocDo != null && num_(result.diem) > truocDo ? 'TIEN_BO' : 'CO_GANG';
  return out;
}

/** XP của một bài luyện vừa ghi (kèm KHAC_PHUC cho câu gốc lên màu). */
function xpForPractice_(st, p, graded, result, out, now, qs) {
  var lyDo = xpSerious_(graded.items, result.thoiGianGiay, p.dur);
  var nghiemTuc = lyDo === '';
  if (!lyDo && !xpDuDung_(graded.items)) lyDo = 'IT_DUNG';
  var evs = lyDo ? [] : [{ ma: 'LUYEN', nguon: result.id, kieu: p.kieu, bai: p.nb ? str_(p.nb) : '', tt: p.tt ? str_(p.tt) : '' }]; // kieu: Pha 11 (đếm nhiệm vụ); bai, tt: Pha 18
  var kp = [], quen = false;
  if (Array.isArray(out.khacPhuc) && out.khacPhuc.length) {
    var rows = nbRows_(st);
    out.khacPhuc.forEach(function (x) {
      var sau = XP_MAU[x.sau] || 0;
      if (sau <= (XP_MAU[x.truoc] || 0)) return;
      var da = parseJson_(rows[x.key] && rows[x.key].xp, {}) || {};
      if (x.sau === 'xanh' && x.truoc !== 'xanh' && da.k === 'xanh') quen = true; // Pha 14: Quen mặt rồi nhé
      if (sau <= (XP_MAU[da.k] || 0)) return;
      kp.push({ ma: 'KHAC_PHUC', nguon: x.key, mau: x.sau });
    });
  }
  nvEnsureSafe_(st, now);
  var hocLuyen = chuoiHocLuyen_(graded.items, result.thoiGianGiay, p.dur);
  var hhB = null; // Pha 14
  try {
    hhB = { rid: result.id, kind: 'luyen', kieu: str_(p.kieu), items: graded.items.map(function (g, i) { return hhCau_(g, qs && qs[i]); }), serious: nghiemTuc, hetLuot: false,
      diem: num_(result.diem), goal: null, san: 0, dur: num_(p.dur), used: num_(result.thoiGianGiay), roi: '', lanDau: null, t: now, lapTT: !!p.tt && !(out.thiThu && out.thiThu.lanDau) };
  } catch (eB) { hhB = null; }
  var hhNb = null;
  if (Array.isArray(out.khacPhuc) && out.khacPhuc.length) { try { hhNb = nbCompute_(st); } catch (eNb) { hhNb = null; } }
  var res = xpAward_(st, evs.concat(kp), now, {
    once: 'p_' + p.pid, hh: hhB, hhNb: hhNb, hhQuen: quen,
    nvThem: p.tt && !xpSerious_(graded.items, result.thoiGianGiay, p.dur) ? [{ ma: 'THI_THU_NOP', nguon: result.id, tt: str_(p.tt) }] : null,
    nrTT: out.thiThu && out.thiThu.lanDau && !xpSerious_(graded.items, result.thoiGianGiay, p.dur) ? { up: !!out.thiThu.len } : null, // Pha 18: huy hiệu Về đích (soát G-4: bài nghiêm túc)
    tcNhanh: +p.dur > 0 && result.thoiGianGiay * 3 < +p.dur ? Math.ceil(+p.dur / 180) : 0, // Pha 19 (thầy chốt 23/12): dưới 1/3 thời gian thì câu sửa không góp cho lớp; số = phút cần ở lại
    hoc: hocLuyen === '', // Pha 12: nghiêm túc (kể cả hết lượt XP, chạm trần); đúng < 1/3 thì cần ≥ 80% câu và ≥ 1/2 thời gian (thầy chốt 10/12)
    filter: function (list) {
      var fresh = xpNbFresh_(st);
      return list.filter(function (e) {
        if (e.ma !== 'KHAC_PHUC') return true;
        var da = parseJson_(fresh[e.nguon] && fresh[e.nguon].xp, {}) || {};
        return (XP_MAU[e.mau] || 0) > (XP_MAU[da.k] || 0);
      });
    },
    after: function (got) {
      var marks = got.filter(function (e) { return e.ma === 'KHAC_PHUC'; });
      if (marks.length) xpMarkNotebook_(st, marks.map(function (e) { return { key: e.nguon, set: { k: e.mau } }; }));
    }
  });
  if (!res) return null;
  if (lyDo) res.lyDo = lyDo;
  if (lyDo === 'IT_DUNG') res.canDung = xpCanDung_(graded.items);
  var bua = { cau: Math.ceil(graded.items.length * CHUOI_BUA_CAU - 1e-9), phut: Math.ceil((+p.dur || 0) * CHUOI_BUA_GIO / 60) };
  if (hocLuyen === 'IT_DUNG_BUA') res.chuoiKhong = bua;
  if (hocLuyen === 'SAI_HET') res.chuoiSai = chuoiSaiHet_(st, now, bua);
  // khách hàng Pha 19: làm vội mà hôm nay chưa có ngày học thì nói rõ cần gì (hôm nay đã có ngày học thì thôi)
  if (hocLuyen === 'KHONG_NGHIEM_TUC') {
    try {
      if (chuoiParse_(xpRowOf_(st.id)).lich[dayOf_(now)] !== 'h') res.ngayKhong = { cau: Math.ceil(graded.items.length / 2), phut: Math.ceil((+p.dur || 0) / 180) };
    } catch (eN) { /* chỉ là lời nhắc */ }
  }
  // Pha 12 (thầy chốt 10/12): bài chưa nghiêm túc hoặc đúng < 1/3 thì nhân vật không nói câu khen "Luyện đều…"
  var kpCo = res.cong.some(function (c) { return c.ma === 'KHAC_PHUC'; });
  res.tinhHuong = kpCo ? 'KHAC_PHUC' : lyDo ? '' : 'LUYEN_XONG';
  return res;
}

/** Đọc lại SoTay của em (bỏ bản nhớ trong lần chạy) — dùng trong khóa để kiểm dấu "đã thưởng" mới nhất. */
function xpNbFresh_(st) {
  delete MEMO_['__rw_SoTay\u0001studentId\u0001' + st.id];
  return nbRows_(st);
}

/** Ghi dấu "đã thưởng" vào cột xp của SoTay (gọi trong khóa). marks [{key, set:{g?|k?}}]. */
function xpMarkNotebook_(st, marks) {
  delete MEMO_['__rw_SoTay\u0001studentId\u0001' + st.id];
  var rows = nbRows_(st);
  nbWriteRows_(st, marks.map(function (m) {
    var cur = parseJson_(rows[m.key] && rows[m.key].xp, {}) || {};
    return { key: m.key, fields: { xp: JSON.stringify(Object.assign(cur, m.set)) } };
  }));
}

/** Sau khi học sinh lưu loại lỗi / ghi chú: câu nào vừa đủ điều kiện GHI_CHU thì thưởng (mỗi câu một lần). */
function xpForNotes_(st, keys) {
  try {
    delete MEMO_['__rw_SoTay\u0001studentId\u0001' + st.id];
    var rows = nbRows_(st);
    var evs = [];
    keys.forEach(function (k) {
      var r = rows[k];
      if (!r || k === NB_CHUNG) return;
      var ma = str_(r.loai);
      if (!NB_LOAI[ma] || ma === 'CHUA_RO' || str_(r.nguon) !== 'HS') return;
      if (!xpGhiChuDu_(r.ghiChu)) return;
      if ((parseJson_(r.xp, {}) || {}).g) return;
      evs.push({ ma: 'GHI_CHU', nguon: k, loai: ma });
    });
    if (!evs.length) { hhSoTayNhe_(st); return null; } // Pha 14: phân loại / ghi chú vẫn đếm huy hiệu
    nvEnsureSafe_(st, Date.now());
    return xpAward_(st, evs, Date.now(), {
      hhTinhLai: false, hhSoTay: true,
      filter: function (list) {
        var fresh = xpNbFresh_(st);
        return list.filter(function (e) { return !(parseJson_(fresh[e.nguon] && fresh[e.nguon].xp, {}) || {}).g; });
      },
      after: function (got) { xpMarkNotebook_(st, got.map(function (e) { return { key: e.nguon, set: { g: 1 } }; })); }
    });
  } catch (e) { return null; }
}

/** Câu thoại: lọc theo hướng của em + TAT_CA, đang bật. Trang LoiThoai trống / thiếu tình huống → câu mặc định. */
function xpLines_(huong, tinhHuong) {
  var rows = [];
  try { rows = readTable_('LoiThoai'); } catch (e) { rows = []; }
  var hit = rows.filter(function (r) {
    var h = str_(r.huong) || 'TAT_CA';
    return str_(r.tinhHuong) === tinhHuong && str_(r.cau) && (h === 'TAT_CA' || h === huong) && !(str_(r.bat) && !yes_(r.bat));
  }).map(function (r) { return str_(r.cau); });
  if (hit.length) return hit;
  return XP_THOAI_MAC_DINH.filter(function (d) { return d[1] === tinhHuong && (d[0] === 'TAT_CA' || d[0] === huong); }).map(function (d) { return d[2]; });
}
function xpPick_(arr, n) {
  var a = arr.slice(), out = [];
  while (a.length && out.length < n) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
  return out;
}


/* =====================================================================
 *  PHA 11 — NHIỆM VỤ NGÀY THEO ĐIỂM YẾU (docs/spec/pha-11-nhiem-vu-ngay.md)
 *  Mỗi ngày tối đa 1 nhiệm vụ mỗi nhóm: A Làm đề, B Sửa lỗi, C Hiểu lỗi. Lưu ở cột ThanhTich.nhiemVu (JSON).
 *  Tiến độ đếm từ các sự kiện XP của Pha 10 (đã qua điều kiện nghiêm túc + giới hạn loại), trong khóa của xpAward_.
 * ===================================================================== */
var NV_CAU = 3;      // Q4: số câu của nhiệm vụ Sửa lỗi / Ghi chú
var NV_LICH = 7;     // số ngày giữ lịch sử
var NV_OFF = 'Nhiệm vụ ngày đang tắt.';

function nvOn_() {
  if (!thanhTichOn_()) return false;
  var v = str_(getSetting_('CHO_NHIEM_VU'));
  return v === '' || yes_(v);
}
function nvParse_(v) {
  var o = parseJson_(v, null);
  if (!o || typeof o !== 'object' || !Array.isArray(o.ds)) return null;
  // soát Pha 11 G-2: ô sửa tay sai cấu trúc → bỏ phần hỏng, không làm lỗi trang chủ / bảng lớp
  o.ds = o.ds.filter(function (t) { return t && typeof t === 'object' && typeof t.ma === 'string'; });
  o.ds.forEach(function (t) { if (!Array.isArray(t.k)) t.k = []; t.da = num_(t.da) || 0; t.can = Math.max(1, num_(t.can) || 1); });
  var lich = {};
  if (o.lich && typeof o.lich === 'object' && !Array.isArray(o.lich)) Object.keys(o.lich).forEach(function (d) {
    var x = o.lich[d];
    if (Array.isArray(x) && x.length === 2) lich[d] = [num_(x[0]) || 0, num_(x[1]) || 0];
  });
  o.lich = lich;
  if (!o.alt || typeof o.alt !== 'object') o.alt = {};
  return o;
}
/** Việc tính cho "xong hết": bỏ đề thi thử (việc của tuần, thầy chốt 22/12); hôm chỉ có đề thi thử thì tính nó. */
function nvNgan_(nv) {
  var ng = nv.ds.filter(function (t) { return t.ma !== 'THI_THU'; });
  return ng.length ? ng : nv.ds;
}
function nvXong_(nv) { return nvNgan_(nv).filter(function (t) { return t.xong; }).length; }
function nvAddDays_(day, n) {
  var d = day.split('-').map(Number);
  return new Date(Date.UTC(d[0], d[1] - 1, d[2] + n)).toISOString().slice(0, 10);
}

/** Mọi việc phù hợp với em hôm nay, theo nhóm, ưu tiên trước. Chỉ đọc. */
function nvCands_(st, now) {
  var out = { A: [], B: [], C: [] };
  var pOn = practiceOn_(), nbOn = notebookOn_();
  var nb = null;
  if (nbOn) { try { nb = nbCompute_(st); } catch (e) { nb = null; } }
  // A1: đề thi đang mở em chưa nộp lượt nào, hạn gần nhất trước
  var mine = {};
  rowsWhere_('KetQua', 'studentId', st.id).forEach(function (r) { mine[r.examId] = 1; });
  var counts = countQuestions_();
  readTable_('DeThi').filter(function (e) {
    return examVisibleTo_(e, st) && examStatus_(e).open && (counts[e.id] || 0) > 0 && !mine[e.id];
  }).map(function (e) { return { e: e, het: timeOf_(e.ketThuc) || Infinity }; })
    .sort(function (a, b) { return (a.het - b.het) || String(a.e.tieuDe).localeCompare(String(b.e.tieuDe)); })
    .forEach(function (x) {
      out.A.push({ ma: 'DE_THI', can: 1, goi: { examId: x.e.id, tieuDe: str_(x.e.tieuDe) }, chu: 'Làm đề thi: ' + str_(x.e.tieuDe),
        vs: x.het < Infinity ? 'Đề đóng lúc ' + fmtDateTime_(new Date(x.het)).slice(0, 16) : 'Đề thi đang mở, em chưa làm lượt nào' });
    });
  var cand = null;
  if (pOn && nb) {
    // A2: đề nhanh — bài sai nhiều nhất của chương nặng nhất còn chưa xanh, bài phải có câu trong pool
    cand = practiceCandidates_(st);
    var coBai = {};
    cand.forEach(function (x) { coBai[x.bai] = 1; });
    // giáo viên duyệt 10/12 (Q2 sau khách hàng): chỉ đếm câu hổng kiến thức CÒN đỏ/vàng, từ bài làm nghiêm túc
    var nghiemTuc = nvSerious_(st);
    var byCh = {}, chList = [];
    nb.items.forEach(function (x) {
      if (x.mau === 'xanh' || x.go || !coBai[x.bai] || !NB_LOAI[x.loi.ma] || NB_LOAI[x.loi.ma].nhom === 'SAI_NGOO' || !nghiemTuc(x)) return;
      var c = byCh[x.chuong] || (byCh[x.chuong] = { so: 0, bai: {}, ten: x.chuong });
      if (!c.so) chList.push(c);
      c.so++; c.bai[x.bai] = (c.bai[x.bai] || 0) + 1;
    });
    chList.sort(function (a, b) { return (b.so - a.so) || sortVi_(a.ten, b.ten); });
    if (chList.length) {
      var c0 = chList[0], b0 = Object.keys(c0.bai).sort(function (a, b) { return (c0.bai[b] - c0.bai[a]) || sortVi_(a, b); })[0];
      out.A.push({ ma: 'DE_NHANH', can: 1, goi: { bai: b0 }, chu: 'Làm 1 đề nhanh 10 phút · ' + b0,
        vs: 'Bài em còn nhiều câu đỏ/vàng nhất trong Sổ tay (' + c0.bai[b0] + ' câu)' });
    }
  }
  if (pOn) out.A.push({ ma: 'LUYEN_DE', can: 1, chu: 'Làm 1 đề luyện tập', vs: 'Mỗi ngày một đề giữ tay quen đề' });
  // B: sửa câu Sổ tay (cần luyện tập để làm đề khắc phục), không có thì luyện câu đã sai
  if (pOn && nb) {
    // khách hàng Pha 11: chỉ giao câu đề khắc phục dựng được hôm nay (làm lại được câu gốc, hoặc pool có câu cùng bài/chương);
    // câu của đề thi còn mở, chưa công bố lời giải, không có câu tương tự thì chưa giao (tránh nhiệm vụ không làm được)
    var exs = {};
    readTable_('DeThi').forEach(function (e) { exs[e.id] = e; });
    var rctx = { exams: exs, blocked: blockedBankIds_(), pool: poolIndex_(), now: now, qsOf: {} };
    var coBai2 = {}, coCh2 = {};
    (cand || practiceCandidates_(st)).forEach(function (c) { if (c.bai) coBai2[c.bai] = 1; if (c.chuong) coCh2[c.chuong] = 1; });
    var sua = nb.items.filter(function (x) {
      if (x.mau === 'xanh' || x.go) return false;
      if ((x.bai && coBai2[x.bai]) || (x.chuong && coCh2[x.chuong])) return true;
      try { return !!nbRedoQid_(x, rctx); } catch (e) { return false; }
    });
    if (sua.length) {
      var doN = sua.filter(function (x) { return x.mau === 'do'; }).length;
      out.B.push({ ma: 'SUA_CAU', can: Math.min(NV_CAU, sua.length), chu: 'Sửa ' + Math.min(NV_CAU, sua.length) + ' câu đỏ/vàng trong Sổ tay',
        vs: doN ? 'Sổ tay còn ' + doN + ' câu đỏ' : 'Sổ tay còn ' + sua.length + ' câu vàng' });
    }
  }
  if (pOn) {
    var sai = 0;
    try { sai = wrongList_(st).length; } catch (e) { sai = 0; }
    if (sai) out.B.push({ ma: 'CAU_SAI', can: 1, chu: 'Luyện lại câu đã sai', vs: 'Còn ' + sai + ' câu em sai chưa làm lại đúng' });
  }
  // C: ghi chú lỗi (câu em chưa tự phân loại, chưa thưởng) / ôn một lỗi lặp lại
  if (nb) {
    var rows = nbRows_(st);
    var chua = nb.items.filter(function (x) {
      return x.loi.nguon !== 'HS' && !(parseJson_(rows[x.key] && rows[x.key].xp, {}) || {}).g;
    }).length;
    var lap = pOn ? nb.tongHop.saiNgoo.filter(function (x) { return x.lapLai; })[0] : null;
    var gc = chua ? { ma: 'GHI_CHU', can: Math.min(NV_CAU, chua), chu: 'Ghi chú lỗi cho ' + Math.min(NV_CAU, chua) + ' câu sai', vs: 'Còn ' + chua + ' câu chưa phân loại lỗi' } : null;
    var ol = lap ? { ma: 'ON_LOI', can: 1, goi: { loi: lap.ma, ten: lap.ten }, chu: 'Làm đề "Ôn một lỗi: ' + lap.ten + '"', vs: 'Lỗi ' + lap.ten + ' em lặp lại (' + lap.so + ' câu)' } : null;
    (chua >= NV_CAU ? [gc, ol] : [ol, gc]).forEach(function (x) { if (x) out.C.push(x); });
  }
  return out;
}

/** Bộ nhiệm vụ hôm nay theo điểm yếu (không ngẫu nhiên): việc đầu tiên mỗi nhóm; nhóm trống thì bỏ (Q5). */
function nvPick_(st, now) {
  var nr = null; // Pha 18: trong nước rút dùng bộ nhiệm vụ tăng cường (lỗi thì về bộ thường; khóa bận thì để lần sau chọn, không ghi bộ thường cho cả ngày — soát G-3)
  try { nr = nrNvCtx_(st, now); } catch (eNr) { if (eNr && eNr.khoaBan) throw eNr; nr = null; try { console.error('nrNvCtx_: ' + (eNr && eNr.message || eNr)); } catch (x) { /* bỏ qua */ } }
  if (nr) return nrNvPick_(st, now, nr);
  var c = nvCands_(st, now), ds = [], alt = {};
  ['A', 'B', 'C'].forEach(function (nh) {
    if (!c[nh].length) return;
    var t = c[nh][0];
    ds.push(nvTask_(t, nh));
    alt[nh] = c[nh].length - 1;
  });
  return { ds: ds, alt: alt };
}
function nvTask_(t, nh) {
  var o = { ma: t.ma, nh: nh, can: t.can, da: 0, k: [], chu: t.chu, vs: t.vs, xong: 0 };
  if (t.goi) o.goi = t.goi;
  return o;
}

/** Nhiệm vụ hôm nay của em: tạo một lần mỗi ngày (chọn ngoài khóa, ghi trong khóa, kiểm lại ngày). */
/** Câu Sổ tay đến từ bài làm nghiêm túc? (bài có XP NOP/DUNG/LUYEN/MUC_TIEU; bài trước khi có nhật ký XP của em thì tính là nghiêm túc) */
function nvSerious_(st) {
  var ok = {}, first = Infinity;
  try {
    rowsWhere_('NhatKyXP', 'studentId', st.id).forEach(function (l) {
      var t = timeOf_(l.luc);
      if (t && t < first) first = t;
      if (['NOP', 'DUNG', 'LUYEN', 'MUC_TIEU'].indexOf(str_(l.ma)) >= 0) ok[str_(l.nguon)] = 1;
    });
  } catch (e) { return function () { return true; }; }
  return function (x) {
    var src = x.nguon || {}, rid = str_(src.resultId);
    if (!rid || ok[rid]) return true;
    var t = timeOf_(src.nopLuc);
    return !t || t < first;
  };
}
/** Soát Pha 11 N-1: nộp bài / ghi chú trước khi mở trang chủ trong ngày vẫn được đếm cho nhiệm vụ hôm nay. Lỗi không làm hỏng việc chính. */
function nvEnsureSafe_(st, now, ms) {
  if (!nvOn_()) return null;
  try { return nvEnsure_(st, now, ms); } catch (e) { try { console.error('nvEnsure_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ } return null; }
}
/** ms: thời gian chờ khóa tối đa (trang chủ chờ ngắn — soát Pha 11 N-3; hết giờ thì lần sau tạo). */
function nvEnsure_(st, now, ms) {
  var day = dayOf_(now);
  // Pha 18 (soát G-19): thầy tắt nước rút, xóa hoặc dời kỳ thi giữa ngày mà em chưa làm việc nào (kỳ thi chỉ xem ở trang chủ, nộp bài không đọc thêm trang) → chọn lại bộ thường
  var con = function (nv) { return !!nv && nv.ngay === day && !(nv.nr && !(ms ? nrCtx_(st, now) : nrOn_()) && !nv.du && !nv.ds.some(function (t) { return t.da || t.xong; })); };
  var s0 = xpState_(xpRowOf_(st.id), now);
  if (con(s0.nv)) return s0.nv;
  var pick = nvPick_(st, now);
  return withLock_(function () {
    var row = xpRowOf_(st.id, true);
    var s = xpState_(row, now);
    if (con(s.nv)) return s.nv;
    var lich = (s.nv && s.nv.lich) || {};
    if (s.nv && s.nv.ngay && s.nv.ds.length) lich[s.nv.ngay] = [nvXong_(s.nv), nvNgan_(s.nv).length];
    var tu = nvAddDays_(day, -NV_LICH);
    Object.keys(lich).forEach(function (d) { if (d < tu || d >= day) delete lich[d]; });
    s.nv = { ngay: day, ds: pick.ds, alt: pick.alt, doi: 0, du: 0, lich: lich };
    if (pick.nr) s.nv.nr = 1; // Pha 18: bộ nhiệm vụ nước rút
    xpSave_(st.id, row, s, now);
    return s.nv;
  }, ms);
}

/** Sự kiện XP (đã qua giới hạn loại) → nhiệm vụ nào được đếm. */
function nvMatch_(t, e) {
  switch (t.ma) {
    case 'DE_THI': return e.ma === 'NOP';
    case 'LUYEN_DE': return e.ma === 'LUYEN';
    case 'DE_NHANH': return e.ma === 'LUYEN' && e.kieu === 'NHANH';
    case 'CAU_SAI': return e.ma === 'LUYEN' && e.kieu === 'CAU_SAI';
    case 'ON_LOI': return e.ma === 'LUYEN' && e.kieu === 'KHAC_PHUC';
    case 'SUA_CAU': return e.ma === 'KHAC_PHUC';
    case 'GHI_CHU': return e.ma === 'GHI_CHU' && e.loai !== 'DOAN_MO'; // giáo viên duyệt 10/12 (Q1): đoán mò không tính nhiệm vụ Ghi chú
    case 'THI_THU': return e.ma === 'THI_THU_NOP' && (!t.goi || e.tt === t.goi.id); // Pha 18, thầy chốt 22/12: làm nghiêm túc là xong, kể cả đúng dưới 1/3
    case 'ON_BAI': return e.ma === 'LUYEN' && e.kieu === 'NHANH' && (!t.goi || !e.bai || e.bai === t.goi.bai); // Pha 18
  }
  return false;
}

/** Trong khóa (xpAward_): đếm tiến độ; trả { doi, ds, moiXong, du, duMoi, thuong:[{ma:'NV'|'NV_DU', nguon}] } hoặc null. */
function nvTick_(s, passed, now) {
  if (!passed.length || !s.nv || s.nv.ngay !== dayOf_(now) || !s.nv.ds.length || !nvOn_()) return null;
  var nv = s.nv, moiXong = [], thuong = [], doi = false;
  passed.forEach(function (e) {
    nv.ds.forEach(function (t) {
      if (t.xong || !nvMatch_(t, e)) return;
      var k = str_(e.nguon);
      if (t.k.indexOf(k) >= 0) return; // một bài / một câu chỉ đếm một lần
      t.k.push(k); t.da = Math.min(t.can, t.da + 1); doi = true;
      if (t.da >= t.can) { t.xong = 1; moiXong.push(t.ma); thuong.push({ ma: 'NV', nguon: 'NV:' + t.ma }); }
    });
  });
  var duMoi = false;
  if (!nv.du && nvXong_(nv) === nvNgan_(nv).length) { nv.du = 1; duMoi = true; doi = true; thuong.push({ ma: 'NV_DU', nguon: 'NV_DU:' + nv.ngay, xp: nv.nr ? XP_NV_DU_NR : XP_LUAT.NV_DU }); } // Pha 18: nước rút +25
  if (!doi) return null;
  return { doi: true, ds: nv.ds, moiXong: moiXong, du: nv.du, duMoi: duMoi, thuong: thuong, luat: { NV: XP_LUAT.NV, NV_DU: nv.nr ? XP_NV_DU_NR : XP_LUAT.NV_DU } }; // Pha 18: trang kết quả ghi đúng +25
}

/** Số ngày đủ nhiệm vụ trong tuần này (kể cả hôm nay). */
function nvDuTuan_(nv, now) {
  if (!nv) return 0;
  var wk = xpWeek_(now), day = dayOf_(now), n = 0;
  Object.keys(nv.lich || {}).forEach(function (d) { var v = nv.lich[d]; if (d >= wk && d < day && v[1] && v[0] >= v[1]) n++; });
  if (nv.ngay === day && nv.du) n++;
  // soát Pha 11 N-2: ngày cũ chưa kịp chuyển vào lịch (em chưa mở web hôm nay) vẫn được đếm
  else if (nv.ngay && nv.ngay < day && nv.ngay >= wk && !(nv.lich || {})[nv.ngay] && nv.ds && nv.ds.length && nvXong_(nv) >= nvNgan_(nv).length) n++;
  return n;
}
function nvShort_(ds) {
  return ds.map(function (t) { var o = { ma: t.ma, nh: t.nh, chu: t.chu, can: t.can, da: t.da, xong: t.xong }; if (t.goi) o.goi = t.goi; return o; });
}
/** Phần nv của xpMe / bootstrap. */
function nvView_(nv, now) {
  var day = dayOf_(now), lich7 = [];
  for (var i = 6; i >= 0; i--) {
    var d = nvAddDays_(day, -i);
    var v = d === day ? (nv.ds.length ? [nvXong_(nv), nvNgan_(nv).length] : null) : (nv.lich && nv.lich[d]) || null;
    lich7.push({ ngay: d, v: v });
  }
  return {
    ds: nv.ds.map(function (t) { var o = nvShort_([t])[0]; o.vs = t.vs; o.coDoi = !nv.doi && !t.da && !t.xong && (nv.alt && nv.alt[t.nh] > 0) ? 1 : 0; return o; }),
    doi: nv.doi, du: nv.du, lich7: lich7, duTuan: nvDuTuan_(nv, now), luat: { NV: XP_LUAT.NV, NV_DU: nv.nr ? XP_NV_DU_NR : XP_LUAT.NV_DU }, nr: nv.nr ? 1 : 0
  };
}

/** Học sinh đổi 1 nhiệm vụ/ngày (Q3): {ma} → {chon:[…]}; {ma, moi} → {nv}. */
function apiNvDoi_(req) {
  var st = requireStudent_(req);
  if (!nvOn_()) throw new Error(NV_OFF);
  var now = Date.now(), day = dayOf_(now), ma = str_(req.ma), moi = str_(req.moi);
  var nv = nvEnsure_(st, now);
  var check = function (n) {
    var t = n.ds.filter(function (x) { return x.ma === ma; })[0];
    if (!t) throw new Error('Hôm nay em không có nhiệm vụ này.');
    if (n.doi) throw new Error('Hôm nay em đã đổi 1 lần rồi.');
    if (t.da || t.xong) throw new Error('Chỉ đổi được nhiệm vụ chưa bắt đầu.');
    return t;
  };
  var t0 = check(nv);
  var dang = {};
  nv.ds.forEach(function (x) { dang[x.ma] = 1; });
  var chon = nvCands_(st, now)[t0.nh].filter(function (x) { return !dang[x.ma]; });
  if (!moi) return { chon: chon.map(function (x) { return { ma: x.ma, chu: x.chu, vs: x.vs }; }) };
  var c = chon.filter(function (x) { return x.ma === moi; })[0];
  if (!c) throw new Error('Không đổi được sang việc này (chỉ đổi sang việc cùng nhóm còn phù hợp).');
  return withLock_(function () {
    var row = xpRowOf_(st.id, true);
    var s = xpState_(row, now);
    if (!s.nv || s.nv.ngay !== day) throw new Error('Nhiệm vụ đã sang ngày mới, em tải lại trang nhé.');
    var t = check(s.nv);
    s.nv.ds[s.nv.ds.indexOf(t)] = nvTask_(c, t.nh);
    s.nv.doi = 1;
    xpSave_(st.id, row, s, now);
    return { nv: nvView_(s.nv, now) };
  });
}

/** Phần xp gửi kèm bài vừa nộp (chỉ khi công tắc bật). */
function xpView_(res) {
  if (!res || !thanhTichOn_()) return null;
  var h = res.nhanVat || 'tinhTu';
  var v = {
    cong: res.cong, tong: res.tong, truoc: res.truoc, sau: res.sau, capTruoc: xpLevel_(res.truoc), capSau: xpLevel_(res.sau),
    homNay: res.homNay, tran: res.tran, chamTran: res.chamTran, hetLuot: res.hetLuot, nhanVat: res.nhanVat, thoai: {}
  };
  if (res.lyDo) v.lyDo = res.lyDo;
  if (res.mucTieuSan != null) v.mucTieuSan = res.mucTieuSan;
  if (res.canDung != null) v.canDung = res.canDung;
  if (res.ngayKhong) v.ngayKhong = res.ngayKhong; // Pha 19
  if (res.chuoiKhong) v.chuoiKhong = res.chuoiKhong; // Pha 12: vì sao bài này chưa tính ngày học
  if (res.chuoiSai) v.chuoiSai = res.chuoiSai; // sai hết thì chưa tính ngày học
  var th = res.chamTran && !res.cong.length ? 'CHAM_TRAN' : res.tinhHuong;
  if (th) { v.tinhHuong = th; v.thoai[th] = xpPick_(xpLines_(h, th), 1)[0] || ''; }
  if (v.capSau > v.capTruoc) v.thoai.LEN_CAP = xpPick_(xpLines_(h, 'LEN_CAP'), 1)[0] || '';
  if (res.nv && nvOn_()) { // Pha 11
    v.nv = { ds: nvShort_(res.nv.ds), moiXong: res.nv.moiXong, du: res.nv.du, duMoi: res.nv.duMoi, luat: res.nv.luat };
    if (res.nv.duMoi) v.thoai.NV_XONG = xpPick_(xpLines_(h, 'NV_XONG'), 1)[0] || '';
  }
  if (res.chuoi && res.chuoi.moi) v.chuoi = res.chuoi; // Pha 12: chỉ bài nghiêm túc đầu tiên trong ngày
  if (res.thuong && tdOn_()) v.thuong = res.thuong; // Pha 17: Bứt phá, mốc Đỉnh
  if (res.tt && tcOn_()) v.tt = res.tt; // Pha 19: mốc tháng, phần góp cho lớp
  if (res.nhom) v.nhom = res.nhom; // Pha 13: dòng nhóm dưới kết quả (không có điểm/XP của bạn khác)
  if (res.huyHieu && hhOn_()) { // Pha 14: dòng 🏅 ở trang kết quả
    v.huyHieu = { moi: res.huyHieu.map(function (id) { return hhInfo_(id); }).filter(Boolean).map(function (x) { return { id: x.id, icon: x.icon, ten: x.ten, hang: x.hang }; }) };
    if (!v.huyHieu.moi.length) delete v.huyHieu;
  }
  return v;
}

/** Mục tiêu tối thiểu để được +15 (Q2): TB 3 bài thi gần nhất, chưa có bài thì 5. prev: các hàng KetQua của em theo thứ tự trang tính. */
function xpGoalFloor_(prev) {
  var gan = prev.slice(-3).map(function (r) { return num_(r.diem); });
  return gan.length ? round2_(gan.reduce(function (x, y) { return x + y; }, 0) / gan.length) : XP_MUC_TIEU_SAN;
}

/** bootstrap: lỗi khi đọc XP không làm hỏng trang chủ (soát Pha 10 G-9). */
function xpSummarySafe_(st) {
  try { return xpSummary_(st); } catch (e) {
    try { console.error('xpSummary_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ }
    return { bat: false };
  }
}

/** Tóm tắt cho trang chủ (bootstrap) và mục Thành tích. */
function xpSummary_(st) {
  if (!thanhTichOn_()) return { bat: false };
  var now = Date.now();
  var nv = null;
  var nr = null; // Pha 18: nước rút (chọn bài hôm nay trước khi chọn nhiệm vụ)
  try { nr = nrTrangChu_(st, now); } catch (eNr) { nr = null; try { console.error('nrTrangChu_: ' + (eNr && eNr.message || eNr)); } catch (x) { /* bỏ qua */ } }
  // Pha 11: tạo nhiệm vụ hôm nay (một lần mỗi ngày); chờ khóa tối đa 5 giây, lỗi không làm hỏng trang chủ
  nv = nvEnsureSafe_(st, now, 5000);
  var nhom = null; // Pha 13: tóm tắt nhóm + nhận thưởng mục tiêu tuần (trước khi đọc XP để số XP đã gồm thưởng)
  try { nhom = nhomTomTat_(st, xpState_(xpRowOf_(st.id), now), now); } catch (eNm) { nhom = null; try { console.error('nhomTomTat_: ' + (eNm && eNm.message || eNm)); } catch (x) { /* bỏ qua */ } }
  var tt = null; // Pha 19: dòng thử thách + nhận thưởng khi lớp đã đạt mốc (trước khi đọc XP)
  try { tt = tcTrangChu_(st, now); } catch (eTc) { tt = null; try { console.error('tcTrangChu_: ' + (eTc && eTc.message || eTc)); } catch (x) { /* bỏ qua */ } }
  var s = xpState_(xpRowOf_(st.id, !!(nhom && nhom.moiNhan) || !!(tt && tt.moiNhan)), now);
  var h = s.nhanVat || 'tinhTu';
  var out = {
    bat: true, nhanVat: s.nhanVat, xp: s.xp, cap: xpLevel_(s.xp), homNay: s.xpNgay, xpTuan: s.xpTuan, tran: xpTran_(),
    nguong: XP_CAP.slice(), luat: XP_LUAT, gioiHan: XP_GIOI_HAN,
    mucTieuSan: xpGoalFloor_(readTable_('KetQua').filter(function (r) { return r.studentId === st.id; })),
    thoai: { CHAO: xpPick_(xpLines_(h, 'CHAO'), 5) }
  };
  if (nv) out.nv = nvView_(nv, now);
  if (nr) out.nr = nr;
  if (tt) out.tt = tt;
  try { out.chuoi = chuoiView_(s.ch, now); } catch (eCh) { try { console.error('chuoiView_: ' + (eCh && eCh.message || eCh)); } catch (x) { /* bỏ qua */ } }
  try { out.nhac = nhacMoi_(st, now); } catch (eNh) { out.nhac = null; }
  if (nhom) { out.nhom = nhom.nhom; if (nhom.thuong) out.nhomThuong = nhom.thuong; }
  try { out.coVu = coVuMoi_(st, now); } catch (eCv) { out.coVu = null; }
  try { if (hhOn_()) out.hhMoi = hhMoiDem_(s); } catch (eHh) { /* bỏ qua */ } // Pha 14: chấm đỏ trên Thành tích
  try { var td = tdTrangChu_(st, now); if (td) out.td = td; } catch (eTd) { try { console.error('tdTrangChu_: ' + (eTd && eTd.message || eTd)); } catch (x) { /* bỏ qua */ } } // Pha 17
  try { var hdTb = hdThongBao_(st, now); if (hdTb) out.hoiDap = hdTb; } catch (eHd) { try { console.error('hdThongBao_: ' + (eHd && eHd.message || eHd)); } catch (x) { /* bỏ qua */ } } // Pha 16
  return out;
}

function apiXpMe_(req) {
  var st = requireStudent_(req);
  return xpSummary_(st);
}

function apiXpChon_(req) {
  var st = requireStudent_(req);
  if (!thanhTichOn_()) throw new Error(XP_OFF);
  var h = str_(req.nhanVat);
  if (XP_HUONG.indexOf(h) < 0) throw new Error('Nhân vật không hợp lệ.');
  var now = Date.now();
  withLock_(function () {
    var row = xpRowOf_(st.id, true);
    var s = xpState_(row, now);
    s.nhanVat = h;
    xpSave_(st.id, row, s, now);
    try { var cx = scriptCache_(); if (cx) cx.remove('xhnv'); } catch (e) { /* bỏ qua */ } // bảng xếp hạng thấy nhân vật mới ngay
  });
  return { nhanVat: h, cau: xpPick_(xpLines_(h, 'CHON'), 1)[0] || '' };
}

/** Giáo viên: XP tuần theo lớp, sắp theo XP tuần này giảm dần. Không trả PIN/email. */
function apiAdminXpLop_(req) {
  requireTeacher_(req);
  var lop = str_(req.lop);
  var now = Date.now();
  var by = {};
  readTable_('ThanhTich').forEach(function (r) { by[str_(r.studentId)] = r; });
  var dongThoai = 0;
  try { dongThoai = readTable_('LoiThoai').filter(function (r) { return str_(r.cau); }).length; } catch (e) { dongThoai = 0; }
  var list = activeStudents_().filter(function (s) { return !lop || str_(s.lop) === lop; }).map(function (s) {
    var x = xpState_(by[s.id], now);
    var nvHom = null, nvTuan = 0;
    try { // Pha 11 (soát G-2: một em hỏng không làm lỗi cả lớp)
      nvHom = x.nv && x.nv.ngay === dayOf_(now) && x.nv.ds.length ? [nvXong_(x.nv), nvNgan_(x.nv).length] : null;
      nvTuan = nvDuTuan_(x.nv, now);
    } catch (e) { nvHom = null; nvTuan = 0; }
    var hh = null;
    try { hh = hhTomEm_(x.hh, dayOf_(now)); } catch (eHh) { hh = null; } // Pha 14: cột Huy hiệu
    return { id: s.id, hoTen: s.hoTen, lop: s.lop, nhanVat: x.nhanVat, xp: x.xp, cap: xpLevel_(x.xp), xpTuan: x.xpTuan, xpTuanTruoc: x.xpTuanTruoc,
      nvHomNay: nvHom, nvTuan: nvTuan, huyHieu: hh };
  }).sort(function (a, b) { return (b.xpTuan - a.xpTuan) || (b.xp - a.xp) || String(a.hoTen).localeCompare(String(b.hoTen)); });
  return { lop: lop, bat: thanhTichOn_(), nhiemVu: nvOn_(), huyHieu: hhOn_(), tran: xpTran_(), soCauThoai: dongThoai, hocSinh: list };
}

/* =====================================================================
 *  PHA 12 — CHUỖI NGÀY HỌC + DANH SÁCH CẦN NHẮC (docs/spec/pha-12-chuoi-ngay.md)
 *  Ngày học = ngày (giờ VN) có ít nhất một bài nộp nghiêm túc. Lỡ ≤ CHUOI_LO ngày liền thì chuỗi đứng yên;
 *  từ ngày lỡ thứ 3 tự dùng thẻ giữ lửa (1 thẻ mỗi thứ Hai, giữ tối đa 2); hết thẻ thì chuỗi khép. Không trừ XP.
 *  Lưu ở 7 cột cuối ThanhTich; chỉ ghi khi có ngày học mới (trong khóa của xpAward_).
 * ===================================================================== */
var CHUOI_LO = 2;            // số ngày lỡ liền vẫn giữ chuỗi, không dùng thẻ
var CHUOI_THE_TUAN = 1;      // thẻ phát mỗi thứ Hai
var CHUOI_THE_TOI_DA = 2;    // giữ tối đa
var CHUOI_LICH_GIU = 42;     // số ngày lịch giữ trong lichHoc
var CHUOI_LICH_O = 28;       // số ô lịch gửi giao diện (4 tuần, từ thứ Hai)
var NHAC_MAX_EM = 60;        // số em tối đa mỗi lần gửi lời nhắc
var NHAC_MAX_CHU = 300;      // độ dài tối đa một lời nhắc
var NHAC_HAN_NGAY = 7;       // lời nhắc web hiện tối đa 7 ngày

/** "yyyy-MM-dd" hoặc "dd/MM/yyyy" (Sheets tự đổi ô sang ngày khi cột chưa định dạng văn bản — soát G-7) → "yyyy-MM-dd" hoặc ''. */
function chuoiNgay_(v) {
  var t = str_(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  var m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
/** Đọc phần chuỗi của một hàng ThanhTich (hàng cũ thiếu cột → rỗng; JSON hỏng → dựng lại từ đầu). */
function chuoiParse_(row) {
  row = row || {};
  var lich = parseJson_(row.lichHoc, null);
  if (!lich || typeof lich !== 'object' || Array.isArray(lich)) lich = {};
  Object.keys(lich).forEach(function (d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || ['h', 't'].indexOf(lich[d]) < 0) delete lich[d]; });
  var mat = parseJson_(row.chuoiMat, null);
  if (!mat || typeof mat !== 'object' || !(num_(mat.so) > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(str_(mat.ngay))) mat = null;
  else mat = { so: Math.round(num_(mat.so)), ngay: str_(mat.ngay) };
  var ngayHoc = chuoiNgay_(row.ngayHoc);
  var tuan = chuoiNgay_(row.tuanThe);
  var so = Math.max(0, Math.round(num_(row.chuoi) || 0));
  if (!ngayHoc) so = 0;
  return {
    so: so, max: Math.max(so, Math.round(num_(row.chuoiMax) || 0)), ngayHoc: ngayHoc, lich: lich,
    the: Math.max(0, Math.min(CHUOI_THE_TOI_DA + 1, Math.round(num_(row.theGiu) || 0))), tuanThe: tuan, mat: mat // Pha 17: thẻ thưởng Bứt phá được lên 3
  };
}

/** CHUOI_NGAY_NGHI → { set: {yyyy-MM-dd: 1}, sai: [phần không hiểu] }. Dạng d/M/yyyy, khoảng "a-b", cách nhau , ; hoặc xuống dòng. */
function chuoiNghiParse_(v) {
  var set = {}, sai = [];
  var day = function (x) {
    var m = String(x).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return '';
    var u = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
    if (u.getUTCFullYear() !== +m[3] || u.getUTCMonth() !== +m[2] - 1 || u.getUTCDate() !== +m[1]) return '';
    return u.toISOString().slice(0, 10);
  };
  String(v || '').split(/[,;\n]+/).forEach(function (part) {
    var t = part.trim();
    if (!t) return;
    var ab = t.split(/\s*[-–]\s*/);
    var a = day(ab[0]), b = ab.length === 2 ? day(ab[1]) : ab.length === 1 ? a : '';
    if (!a || !b || b < a || nvDaysBetween_(a, b) > 200) { sai.push(t); return; }
    for (var d = a; d <= b; d = nvAddDays_(d, 1)) set[d] = 1;
  });
  return { set: set, sai: sai };
}
function chuoiNghi_() {
  if (MEMO_.__chuoiNghi) return MEMO_.__chuoiNghi;
  var r = {};
  try { r = chuoiNghiParse_(getSetting_('CHUOI_NGAY_NGHI')).set; } catch (e) { r = {}; }
  MEMO_.__chuoiNghi = r;
  return r;
}
function nvDaysBetween_(a, b) {
  var x = a.split('-').map(Number), y = b.split('-').map(Number);
  return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
}
/** Các ngày lỡ (không học, không phải ngày nghỉ chung) sau `tu` và trước `den` (cả hai không tính). Tối đa 400 ngày. */
function chuoiLoDays_(tu, den, nghi) {
  var out = [];
  if (!tu || tu >= den) return out;
  var n = Math.min(400, nvDaysBetween_(tu, den) - 1);
  for (var i = 1; i <= n; i++) { var d = nvAddDays_(tu, i); if (!nghi[d]) out.push(d); }
  return out;
}
function chuoiLo_(tu, den, nghi) { return chuoiLoDays_(tu, den, nghi).length; }

/** Phát thẻ theo số thứ Hai đã qua kể từ tuanThe (đổi c tại chỗ). */
function chuoiPhat_(c, now) {
  var wk = xpWeek_(now);
  if (c.tuanThe === wk) return;
  // Pha 17: phát hằng tuần dừng ở mức thường nhưng không kéo thẻ thưởng (3) về 2
  if (!c.tuanThe) c.the = Math.max(c.the, Math.min(CHUOI_THE_TOI_DA, CHUOI_THE_TUAN));
  else if (c.tuanThe < wk) c.the = Math.max(c.the, Math.min(CHUOI_THE_TOI_DA, c.the + CHUOI_THE_TUAN * Math.floor(nvDaysBetween_(c.tuanThe, wk) / 7)));
  c.tuanThe = wk;
}

/** Trạng thái hiện thời, KHÔNG ghi: { so, homNay, trangThai, theCon, lo, ao:[ngày dùng thẻ], khep } */
function chuoiState_(c0, now, mai) {
  var c = JSON.parse(JSON.stringify(c0 || chuoiParse_(null)));
  chuoiPhat_(c, now);
  var today = dayOf_(now), nghi = chuoiNghi_();
  var r = { so: c.so, kyLuc: c.max, homNay: c.ngayHoc === today, trangThai: 'chay', theCon: c.the, lo: 0, ao: [], khep: null, c: c };
  if (!c.ngayHoc) { r.trangThai = 'chua'; r.so = 0; return r; }
  if (r.homNay) return r;
  var lo = chuoiLoDays_(c.ngayHoc, today, nghi);
  r.lo = lo.length;
  var can = Math.max(0, lo.length - CHUOI_LO);
  if (can > c.the) {
    r.trangThai = 'khep'; r.so = 0; r.theCon = c.the;
    r.khep = { so: c.so, ngay: lo[CHUOI_LO + c.the] };
    r.ao = []; // soát G-2: chuỗi khép thì không dùng thẻ nào
    return r;
  }
  r.theCon = c.the - can;
  r.ao = lo.slice(CHUOI_LO);
  // hôm nay không học thì mai chuỗi khép? (soát G-3: tính cả thẻ mới thứ Hai và ngày nghỉ chung hôm nay)
  if (!mai && chuoiState_(c0, now + 86400000, true).trangThai === 'khep') r.trangThai = 'cuoi';
  return r;
}

/** Trong khóa (xpAward_): ghi nhận ngày học hôm nay. Trả { moi, so, truoc, dungThe, lo, khepCu, kyLuc, kyLucMoi, kyLucCu, theCon }. */
function chuoiHoc_(s, now) {
  var c = s.ch || (s.ch = chuoiParse_(null));
  var today = dayOf_(now), nghi = chuoiNghi_();
  chuoiPhat_(c, now);
  if (c.ngayHoc === today) return { moi: false, so: c.so, kyLuc: c.max, theCon: c.the };
  var truoc = c.so, maxCu = c.max, dung = 0, khepCu = 0, lo = [];
  if (!c.ngayHoc || c.ngayHoc > today) c.so = 1;
  else {
    lo = chuoiLoDays_(c.ngayHoc, today, nghi);
    var can = Math.max(0, lo.length - CHUOI_LO);
    if (can <= c.the) {
      dung = can; c.the -= can;
      lo.slice(CHUOI_LO).forEach(function (d) { c.lich[d] = 't'; });
      c.so += 1;
    } else {
      khepCu = c.so;
      c.mat = { so: c.so, ngay: lo[CHUOI_LO + c.the] };
      c.so = 1;
    }
  }
  c.max = Math.max(c.max, c.so);
  c.ngayHoc = today;
  c.lich[today] = 'h';
  var tu = nvAddDays_(today, -(CHUOI_LICH_GIU - 1));
  Object.keys(c.lich).forEach(function (d) { if (d < tu || d > today) delete c.lich[d]; });
  return {
    moi: true, so: c.so, truoc: truoc, dungThe: dung, lo: lo.length, khepCu: khepCu,
    kyLuc: c.max, kyLucCu: maxCu, kyLucMoi: c.so > maxCu && maxCu > 0, theCon: c.the, theToiDa: CHUOI_THE_TOI_DA
  };
}

/** Lịch 28 ô từ thứ Hai 3 tuần trước: loai h (học) · t (thẻ) · n (nghỉ chung) · l (lỡ) · f (chưa tới / hôm nay chưa học) · '' (trước khi bắt đầu). */
function chuoiLich_(st, now) {
  var c = st.c, today = dayOf_(now), nghi = chuoiNghi_();
  var ao = {};
  st.ao.forEach(function (d) { ao[d] = 1; });
  var dau = Object.keys(c.lich).sort()[0] || c.ngayHoc || '';
  var tu = nvAddDays_(xpWeek_(now), -21), out = [];
  for (var i = 0; i < CHUOI_LICH_O; i++) {
    var d = nvAddDays_(tu, i), l;
    if (c.lich[d] === 'h') l = 'h';
    else if (c.lich[d] === 't' || ao[d]) l = 't';
    else if (d >= today) l = 'f';
    else if (nghi[d]) l = 'n';
    else if (dau && d > dau) l = 'l';
    else l = '';
    if (l === 'f' && nghi[d]) l = 'n';
    out.push({ ngay: d, loai: l });
  }
  return out;
}

/** Phần chuỗi gửi trang chủ / Thành tích. */
function chuoiView_(c, now) {
  var st = chuoiState_(c, now);
  var thang = dayOf_(now).slice(0, 7);
  return {
    so: st.so, kyLuc: st.kyLuc, homNay: st.homNay, trangThai: st.trangThai, theCon: st.theCon, theToiDa: CHUOI_THE_TOI_DA,
    lo: st.lo, loToiDa: CHUOI_LO, lich: chuoiLich_(st, now),
    thangNay: Object.keys(st.c.lich).filter(function (d) { return st.c.lich[d] === 'h' && d.slice(0, 7) === thang; }).length,
    khep: st.khep
  };
}

/** Ngày bắt đầu tính XP (ScriptProperties THANH_TICH_TU), ghi lần đầu xpAward_ chạy (ghi = true). Chưa có → ''. */
function chuoiMoc_(ghi) {
  if (MEMO_.__ttTu) return MEMO_.__ttTu;
  var p = PropertiesService.getScriptProperties();
  var v = p.getProperty('THANH_TICH_TU') || '';
  if (!v && ghi === false) return '';
  if (!v) { v = dayOf_(Date.now()); p.setProperty('THANH_TICH_TU', v); }
  MEMO_.__ttTu = v;
  return v;
}

/* ---------- lời nhắc của giáo viên ---------- */

function nhacTen_(hoTen) { var p = String(hoTen || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
function nhacRows_() { return readTable_('LoiNhac'); }
/** Lời nhắc web chưa xem, trong 7 ngày, mới nhất của em (hoặc null). */
function nhacMoi_(st, now) {
  var han = now - NHAC_HAN_NGAY * 86400000, best = null;
  nhacRows_().forEach(function (r) {
    if (str_(r.studentId) !== st.id || str_(r.kenh) !== 'WEB' || str_(r.daXem)) return;
    var t = timeOf_(r.luc);
    if (!t || t < han) return;
    if (!best || t >= best.t) best = { t: t, r: r };
  });
  return best ? { id: str_(best.r.id), luc: str_(best.r.luc), noiDung: str_(best.r.noiDung) } : null;
}

function apiNhacDaXem_(req) {
  var st = requireStudent_(req);
  if (!thanhTichOn_()) throw new Error(XP_OFF);
  var id = str_(req.id);
  if (!id) throw new Error('Thiếu mã lời nhắc.');
  return withLock_(function () {
    var r = readTable_('LoiNhac', { fresh: true }).filter(function (x) { return str_(x.id) === id; })[0];
    if (!r || str_(r.studentId) !== st.id) throw new Error('Không tìm thấy lời nhắc.');
    if (!str_(r.daXem)) updateRow_('LoiNhac', r._row, { daXem: fmtDateTime_(new Date()) }, 'id', id);
    return true;
  });
}

function nhacSo_(k, md, lo, hi) {
  var v = str_(getSetting_(k));
  if (!/^\d+$/.test(v)) return md;
  var n = +v;
  return n < lo || n > hi ? md : n;
}
function nhacCaiDat_() {
  return { sauNgay: nhacSo_('NHAC_SAU_NGAY', 3, 2, 14), xpTuan: nhacSo_('NHAC_XP_TUAN', 50, 0, 1000), matChuoi: nhacSo_('NHAC_MAT_CHUOI', 5, 2, 365) };
}

/** Danh sách Cần nhắc (lop '' = mọi lớp). Không trả PIN, email. */
function canNhacList_(lop, now) {
  var cd = nhacCaiDat_(), today = dayOf_(now), nghi = chuoiNghi_();
  var tt = {};
  readTable_('ThanhTich').forEach(function (r) { tt[str_(r.studentId)] = r; });
  var gan = {}, han7 = now - 7 * 86400000;
  nhacRows_().forEach(function (r) {
    var t = timeOf_(r.luc);
    if (!t || t < han7) return;
    var k = str_(r.studentId);
    if (!gan[k] || t >= gan[k].t) gan[k] = { t: t, luc: str_(r.luc), kenh: str_(r.kenh) };
  });
  var moc = chuoiMoc_(false);
  var xetXp = cd.xpTuan > 0 && !!moc && moc <= xpPrevWeek_(xpWeek_(now)); // XP phải chạy trọn tuần trước
  var baiCuoi = null; // ngày nộp bài gần nhất theo em — chỉ đọc khi có em chưa có ngayHoc
  var baiOf = function (sid) {
    if (!baiCuoi) {
      baiCuoi = {};
      ['KetQua', 'KetQuaLuyenTap'].forEach(function (name) {
        readTable_(name).forEach(function (r) {
          var t = timeOf_(r.nopLuc);
          if (!t || str_(r.soCauDung) === '0') return; // sai hết thì không tính là đã học (thầy chốt 24/12/2026)
          var k = str_(r.studentId), d = dayOf_(t);
          if (!baiCuoi[k] || d > baiCuoi[k]) baiCuoi[k] = d;
        });
      });
    }
    return baiCuoi[sid] || '';
  };
  var hocHomNay = 0;
  var list = activeStudents_().filter(function (s) { return !lop || str_(s.lop) === lop; }).map(function (s) {
    var row = tt[s.id];
    var x = xpState_(row, now), stt = null;
    try { stt = chuoiState_(x.ch, now); } catch (e) { stt = chuoiState_(null, now); }
    if (stt.homNay) hocHomNay++;
    var ly = [];
    var cuoi = stt.c.ngayHoc || baiOf(s.id);
    if (!cuoi) ly.push({ ma: 'VANG', so: null });
    else if (cuoi < today) {
      var n = chuoiLo_(cuoi, today, nghi); // soát G-5: đếm ngày đã qua (tới hôm qua), như số ngày lỡ của chuỗi
      if (n >= cd.sauNgay) ly.push({ ma: 'VANG', so: n });
    }
    var khep = stt.khep; // soát G-4: em đã quay lại học (chuoiMat chỉ ghi khi học lại) thì không nhắc vì chuỗi khép
    if (khep && khep.ngay && nvDaysBetween_(khep.ngay, today) <= 7 && khep.so >= cd.matChuoi) ly.push({ ma: 'KHEP', so: khep.so });
    if (xetXp && x.xpTuanTruoc < cd.xpTuan) ly.push({ ma: 'XP_THAP', so: x.xpTuanTruoc });
    var g = gan[s.id] || null;
    return {
      id: s.id, hoTen: s.hoTen, lop: s.lop, lyDo: ly, ngayHocCuoi: cuoi, chuoi: stt.so, kyLuc: stt.kyLuc,
      xpTuanTruoc: x.xpTuanTruoc, nhacLuc: g ? g.luc : '', nhacKenh: g ? g.kenh : ''
    };
  });
  var tong = list.length;
  var rank = function (h) {
    var v = h.lyDo.filter(function (l) { return l.ma === 'VANG'; })[0];
    if (v) return [0, v.so == null ? 1e6 : v.so];
    if (h.lyDo.some(function (l) { return l.ma === 'KHEP'; })) return [1, 0];
    return [2, 0];
  };
  list = list.filter(function (h) { return h.lyDo.length; }).sort(function (a, b) {
    var x = rank(a), y = rank(b);
    return (x[0] - y[0]) || (y[1] - x[1]) || String(a.hoTen).localeCompare(String(b.hoTen));
  });
  return { caiDat: cd, tong: tong, hocHomNay: hocHomNay, hocSinh: list };
}

function apiAdminCanNhac_(req) {
  requireTeacher_(req);
  var r = canNhacList_(str_(req.lop), Date.now());
  r.bat = thanhTichOn_();
  r.lop = str_(req.lop);
  return r;
}

/** Số em cần nhắc toàn trường (đệm 10 phút) cho ô thống kê Tổng quan. Lỗi → null. */
function canNhacDem_() {
  try {
    var cache = scriptCache_(), v = cache && cache.get('canNhacDem');
    if (v != null) return +v;
    var n = canNhacList_('', Date.now()).hocSinh.length;
    if (cache) cache.put('canNhacDem', String(n), 600);
    return n;
  } catch (e) { return null; }
}

function apiAdminNhac_(req) {
  requireTeacher_(req);
  var kenh = str_(req.kenh);
  if (kenh !== 'WEB' && kenh !== 'CHEP') throw new Error('Kênh nhắc không hợp lệ.');
  if (kenh === 'WEB' && !thanhTichOn_()) throw new Error('Bật Thành tích để gửi trên web.');
  var ids = Array.isArray(req.ids) ? req.ids.map(str_).filter(String) : [];
  ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; });
  if (!ids.length) throw new Error('Chưa chọn học sinh nào.');
  if (ids.length > NHAC_MAX_EM) throw new Error('Mỗi lần nhắc tối đa ' + NHAC_MAX_EM + ' em.');
  var mau = String(req.noiDung || '').replace(/<\/?[a-zA-Z!][^>]*>/g, '') // chỉ bỏ thẻ HTML; "1<2" giữ nguyên (giao diện luôn thoát ký tự)
    .replace(/\s+/g, ' ').trim();
  if (!mau) throw new Error('Lời nhắc đang trống.');
  var now = Date.now(), today = dayOf_(now);
  var hs = {};
  activeStudents_().forEach(function (s) { hs[s.id] = s; });
  var codes = {};
  try { canNhacList_('', now).hocSinh.forEach(function (h) { codes[h.id] = h.lyDo.map(function (l) { return l.ma; }).join(','); }); } catch (e) { codes = {}; }
  return withLock_(function () {
    var daNhac = {};
    if (kenh === 'WEB') readTable_('LoiNhac', { fresh: true }).forEach(function (r) {
      if (str_(r.kenh) === 'WEB' && timeOf_(r.luc) && dayOf_(timeOf_(r.luc)) === today) daNhac[str_(r.studentId)] = 1;
    });
    var rows = [], boQua = [], ds = [];
    ids.forEach(function (id, i) {
      var s = hs[id];
      if (!s) { boQua.push({ id: id, lyDo: 'Không tìm thấy học sinh' }); return; }
      if (daNhac[id]) { boQua.push({ id: id, lyDo: 'Đã nhắc trên web hôm nay' }); return; }
      var nd = mau.split('{ten}').join(nhacTen_(s.hoTen)).slice(0, NHAC_MAX_CHU);
      var mid = 'N' + now.toString(36) + '-' + i.toString(36) + '-' + Math.floor(Math.random() * 46656).toString(36);
      rows.push({ id: mid, luc: fmtDateTime_(new Date(now)), studentId: id, lyDo: codes[id] || '', noiDung: nd, kenh: kenh, daXem: '' });
      ds.push({ id: id, hoTen: s.hoTen, noiDung: nd });
    });
    if (rows.length) appendRows_('LoiNhac', rows);
    try { var ca = scriptCache_(); if (ca && rows.length) ca.remove('canNhacDem'); } catch (e) { /* đệm: bỏ qua */ }
    return { gui: rows.length, boQua: boQua, ds: ds };
  });
}

function apiAdminHocSinhChuoi_(req) {
  requireTeacher_(req);
  var id = str_(req.id);
  var s = activeStudents_().filter(function (x) { return x.id === id; })[0];
  if (!s) throw new Error('Không tìm thấy học sinh.');
  var now = Date.now();
  var v = chuoiView_(xpState_(xpRowOf_(id), now).ch, now);
  var diem = readTable_('KetQua').filter(function (r) { return str_(r.studentId) === id; }).slice(-3).reverse()
    .map(function (r) { return { tieuDe: str_(r.tieuDe), diem: num_(r.diem), nopLuc: str_(r.nopLuc) }; });
  return { id: id, hoTen: s.hoTen, lop: s.lop, lich: v.lich, chuoi: v.so, kyLuc: v.kyLuc, trangThai: v.trangThai, theCon: v.theCon, diemGanDay: diem };
}

/** setup(): chép câu thoại mặc định vào LoiThoai khi trang còn trống. */
function seedLoiThoai_() {
  var cur = readTable_('LoiThoai', { fresh: true });
  var add = XP_THOAI_MAC_DINH;
  // Pha 11: Sheet đã có câu thoại (thầy có thể đã sửa) → chỉ chép tình huống mới chưa có câu nào
  if (cur.length) {
    var co = {};
    cur.forEach(function (r) { co[str_(r.tinhHuong)] = 1; });
    add = XP_THOAI_MAC_DINH.filter(function (d) { return !co[d[1]]; });
  }
  if (add.length) appendRows_('LoiThoai', add.map(function (d) { return { huong: d[0], tinhHuong: d[1], cau: d[2], bat: 'CO' }; }));
}

/** Câu thoại mặc định [hướng, tình huống, câu]. Chỗ thay: {ten} {xpCon} {capSau} {nhanVat}. */
var XP_THOAI_MAC_DINH = [
  // Pha 11: xong hết nhiệm vụ hôm nay (NV_XONG) — giáo viên đọc lại trong trang LoiThoai.
  // Ngày có thể chỉ có 1–2 nhiệm vụ → câu thoại không được nói "ba việc".
  ["TAT_CA", "NV_XONG", "Xong hết nhiệm vụ hôm nay! {ten} đúng là có kỷ luật."],
  ["TAT_CA", "NV_XONG", "Việc nhỏ mỗi ngày, cộng lại ra trò. Mai gặp lại nha {ten}."],
  ["TAT_CA", "NV_XONG", "Nhiệm vụ: hoàn thành. Câu sai: bớt đi. Mình: vui hẳn."],
  ["TAT_CA", "NV_XONG", "Hôm nay {ten} học đúng chỗ cần học. Chuẩn bài!"],
  ["TAT_CA", "NV_XONG", "Đủ cả rồi! Giờ nghỉ ngơi cho não nạp lại năng lượng nhé."],
  ["TAT_CA", "NV_XONG", "Không cần học nhiều, chỉ cần học đúng chỗ yếu. Hôm nay {ten} làm đúng thế."],
  ["TAT_CA", "NV_XONG", "Tick xanh hết luôn. Nhìn đã mắt ghê!"],
  ["TAT_CA", "NV_XONG", "Thêm một ngày học thật. Điểm thi đang ghi nhận đó."],
  ["TAT_CA", "NV_XONG", "Xong nhiệm vụ rồi! Mai mình chọn tiếp chỗ {ten} cần luyện nhé."],
  ["TAT_CA", "NV_XONG", "Ngày hôm nay được 10 điểm chăm chỉ. Còn điểm thi thì đang lên dần."],
  ["TAT_CA", "NV_XONG", "Xong hết việc hôm nay rồi, {ten} giỏi quá."],
  ["TAT_CA", "NV_XONG", "Mỗi ngày một chút như này là đến công chuyện luôn."],
  ["TAT_CA", "NV_XONG", "Hết việc rồi, mình đi ngủ trưa được chưa?"],
  ["TAT_CA", "NV_XONG", "Nhiệm vụ hôm nay đã xong. {ten} giữ phong độ nha."],
  ["TAT_CA", "NV_XONG", "Chỗ yếu hôm nay đã được vá. Mai vá tiếp chỗ khác."],
  ["TAT_CA", "NV_XONG", "Hôm nay {ten} không học dồn, chỉ học đều. Đúng bài luôn."],
  ["TAT_CA", "NV_XONG", "Xong cả rồi! Ai bảo ôn thi là khổ?"],
  ["TAT_CA", "NV_XONG", "Xong hết việc rồi. Cảm giác này xứng đáng một cốc trà sữa đó."],
  ["TAT_CA", "NV_XONG", "Mình ghi nhận: hôm nay {ten} chăm và đúng hướng."],
  ["TAT_CA", "NV_XONG", "Hết nhiệm vụ rồi. Muốn làm thêm thì cứ làm, mình vẫn theo dõi XP đó."],
  ["TAT_CA", "CHAO", "Chào {ten}! Hôm nay làm một đề cho ấm tay nhé."],
  ["TAT_CA", "CHAO", "Còn {xpCon} XP nữa là mình lên {capSau} đó."],
  ["TAT_CA", "CHAO", "Một đề mỗi ngày, điểm thi tự khắc lên. Gét gô!"],
  ["TAT_CA", "CHAO", "Sổ tay còn câu đỏ kìa. Sửa vài câu là ngon lành."],
  ["TAT_CA", "CHAO", "Hôm nay mình chill mà vẫn chăm nha {ten}."],
  ["TAT_CA", "CHAO", "Lâu rồi chưa thấy {ten} làm đề nhanh 10 phút. Thử không?"],
  ["TAT_CA", "CHAO", "Ét o ét! Mình đói XP quá, cho mình một đề đi."],
  ["TAT_CA", "CHAO", "Học đều mỗi ngày còn hơn học dồn cả tuần."],
  ["TAT_CA", "DAT_MUC_TIEU", "Đỉnh nóc kịch trần! Đạt mục tiêu rồi, {ten} ơi."],
  ["TAT_CA", "DAT_MUC_TIEU", "Mục tiêu đặt ra là để vượt. Và {ten} vừa vượt thật."],
  ["TAT_CA", "DAT_MUC_TIEU", "Nói là làm, đặt là đạt. Hết nước chấm!"],
  ["TAT_CA", "DAT_MUC_TIEU", "Đạt mục tiêu rồi! Lần sau mình đặt cao hơn chút nhé."],
  ["TAT_CA", "DAT_MUC_TIEU", "Căng đét! Điểm đúng như {ten} hứa với chính mình."],
  ["TAT_CA", "DAT_MUC_TIEU", "Mục tiêu: xong. Tự tin: tăng. XP: về túi."],
  ["TAT_CA", "DAT_MUC_TIEU", "Ai bảo khó? {ten} làm nhìn dễ ợt."],
  ["TAT_CA", "TIEN_BO", "Điểm cao hơn lần trước! Tiến bộ thấy rõ luôn."],
  ["TAT_CA", "TIEN_BO", "So với chính mình hôm qua là thắng rồi. Slay!"],
  ["TAT_CA", "TIEN_BO", "Lên điểm rồi! Cứ đà này là đến công chuyện."],
  ["TAT_CA", "TIEN_BO", "Biểu đồ điểm của {ten} đang đi lên. Đẹp như đồ thị hàm đồng biến."],
  ["TAT_CA", "TIEN_BO", "Tiến bộ không ồn ào, nhưng điểm số thì nói thay."],
  ["TAT_CA", "TIEN_BO", "Hơn lần trước rồi nha. Ghi nhận công sức của {ten}."],
  ["TAT_CA", "TIEN_BO", "Mỗi lần một chút, cộng lại là cả một cú bứt phá."],
  ["TAT_CA", "CO_GANG", "Câu sai đã vào Sổ tay rồi. Sửa xong là điểm lên thôi."],
  ["TAT_CA", "CO_GANG", "Chưa toang đâu! Mỗi câu sai là một bài học miễn phí."],
  ["TAT_CA", "CO_GANG", "Hôm nay chưa như ý, không sao. Mình xem lại câu sai cùng nhau nhé."],
  ["TAT_CA", "CO_GANG", "Người giỏi cũng từng sai. Khác ở chỗ họ sửa lại."],
  ["TAT_CA", "CO_GANG", "Đề này hơi khó nhai. Mở Sổ tay, mình gỡ từng câu."],
  ["TAT_CA", "CO_GANG", "Điểm hôm nay chỉ là một điểm trên đồ thị, chưa phải cả đường đi."],
  ["TAT_CA", "CO_GANG", "Không sao đâu {ten}. Thử lại vài câu khắc phục là lên ngay."],
  ["TAT_CA", "LUYEN_XONG", "Thêm một đề luyện. Chăm thế này thì đề thi sợ {ten} mất."],
  ["TAT_CA", "LUYEN_XONG", "Luyện xong! Kiến thức vừa được tưới thêm một lượt."],
  ["TAT_CA", "LUYEN_XONG", "Một đề luyện nhỏ, một bước tiến to."],
  ["TAT_CA", "LUYEN_XONG", "Xong đề luyện rồi, nhớ xem lời giải câu sai nha."],
  ["TAT_CA", "LUYEN_XONG", "Tay quen đề thì vào phòng thi không run."],
  ["TAT_CA", "LUYEN_XONG", "Luyện đều thế này là keo lỳ tái châu luôn."],
  ["TAT_CA", "KHAC_PHUC", "Câu từng sai giờ làm đúng rồi. Lỗi này hết đường quay lại!"],
  ["TAT_CA", "KHAC_PHUC", "Sổ tay vừa bớt một vệt đỏ. Đã quá!"],
  ["TAT_CA", "KHAC_PHUC", "Sửa được lỗi cũ là cách lên điểm nhanh nhất."],
  ["TAT_CA", "KHAC_PHUC", "Lỗi cũ: bye bye. {ten}: level up."],
  ["TAT_CA", "KHAC_PHUC", "Câu khó hôm trước giờ chỉ là chuyện nhỏ."],
  ["TAT_CA", "KHAC_PHUC", "Đỏ thành vàng, vàng thành xanh. Sổ tay đang đẹp dần."],
  ["TAT_CA", "LEN_CAP", "Lên cấp rồi! Giờ mình là {nhanVat} đó nha."],
  ["TAT_CA", "LEN_CAP", "Chấn động! {ten} vừa giúp mình thành {nhanVat}."],
  ["TAT_CA", "LEN_CAP", "Cấp mới, dáng mới, quyết tâm mới!"],
  ["TAT_CA", "LEN_CAP", "Nhìn mình xem, {nhanVat} xịn xò chưa?"],
  ["TAT_CA", "LEN_CAP", "Lên cấp nhờ {ten} chăm làm đề đó. Cảm ơn nha!"],
  ["TAT_CA", "CHON", "Từ giờ mình đi cùng {ten} nhé. Làm đề là mình lớn lên."],
  ["TAT_CA", "CHON", "Rất vui được làm bạn đồng hành của {ten}!"],
  ["TAT_CA", "CHON", "Mình sẽ lớn lên mỗi khi {ten} làm đề và sửa câu sai."],
  ["TAT_CA", "CHON", "Hợp đồng đồng hành đã ký. Bắt đầu thôi!"],
  ["TAT_CA", "CHAM_TRAN", "Hôm nay đủ XP rồi. Nghỉ ngơi, mai mình tiếp nhé."],
  ["TAT_CA", "CHAM_TRAN", "XP hôm nay đầy bình rồi. Học tiếp vẫn có lợi, nhưng nhớ ngủ sớm nha."],
  ["TAT_CA", "CHAM_TRAN", "Đã chạm trần XP ngày! {ten} chăm quá trời."],
  ["TAT_CA", "CHAM_TRAN", "Kiến thức thì không có trần, chỉ XP là có thôi. Mai tiếp nhé."],
  ["tinhTu", "CHAO", "*lấp lánh* Chào {ten}. Hôm nay mình gom thêm chút ánh sáng nhé."],
  ["tinhTu", "CHAO", "Ánh sáng đi ba trăm nghìn ki-lô-mét mỗi giây. Mình chỉ cần {ten} đi một đề mỗi ngày."],
  ["tinhTu", "CHAO", "Sắt trong máu {ten} từng là bụi sao đấy. Mình là họ hàng xa đó nha."],
  ["tinhTu", "CHAO", "Còn {xpCon} XP là mình thành {capSau}. Sáng thêm một bậc!"],
  ["tinhTu", "DAT_MUC_TIEU", "Đạt mục tiêu! Cả bầu trời đang lấp lánh vì {ten}."],
  ["tinhTu", "DAT_MUC_TIEU", "Mục tiêu đã chạm tới, như ánh sao chạm tới Trái Đất."],
  ["tinhTu", "TIEN_BO", "Điểm lên rồi, mình cũng sáng hơn một cấp sao biểu kiến."],
  ["tinhTu", "TIEN_BO", "Sao nào cũng sáng dần lên từ một đám bụi. Điểm của {ten} cũng thế."],
  ["tinhTu", "CO_GANG", "Sao băng rơi rồi vẫn để lại vệt sáng. Câu sai cũng để lại bài học."],
  ["tinhTu", "CO_GANG", "Đêm tối mới thấy sao. Hôm nay hơi tối, mai sẽ sáng."],
  ["tinhTu", "CO_GANG", "Mình vẫn ở đây. Sửa vài câu, mình cùng sáng lại."],
  ["tinhTu", "LUYEN_XONG", "Thêm một hạt bụi sao về với mình. Cảm ơn {ten}."],
  ["tinhTu", "LUYEN_XONG", "Luyện đều thế này, lực hấp dẫn của kiến thức kéo mình lớn dần."],
  ["tinhTu", "KHAC_PHUC", "Một vệt đỏ vừa tắt, một ngôi sao vừa sáng."],
  ["tinhTu", "KHAC_PHUC", "Lỗi cũ như sao chổi, đi rồi không quay lại nữa."],
  ["tinhTu", "LEN_CAP", "*bừng sáng* Mình thành {nhanVat} rồi!"],
  ["tinhTu", "LEN_CAP", "Từ bụi vũ trụ đến {nhanVat}. Hành trình vẫn còn dài và đẹp lắm."],
  ["tinhTu", "CHON", "*một chấm bụi bé xíu* Chào {ten}. Mình sẽ thành cả thiên hà, cùng {ten}."],
  ["tinhTu", "CHON", "Mình là bụi sao. Gom đủ đề, mình sẽ tự phát sáng."],
  ["tuTien", "CHAO", "Đạo hữu {ten}, hôm nay tu luyện một đề chứ?"],
  ["tuTien", "CHAO", "Linh khí hôm nay dồi dào. Làm đề là hấp thu tốt nhất."],
  ["tuTien", "CHAO", "Còn {xpCon} XP nữa là đột phá {capSau}. Đừng lười biếng!"],
  ["tuTien", "CHAO", "Tu tiên không có đường tắt. Luyện đề cũng vậy."],
  ["tuTien", "DAT_MUC_TIEU", "Đạt mục tiêu! Đạo tâm vững như bàn thạch."],
  ["tuTien", "DAT_MUC_TIEU", "Hứa với bản thân mà làm được, đó là tu vi thật sự."],
  ["tuTien", "TIEN_BO", "Tu vi tăng tiến rõ rệt. Sư phụ mà thấy chắc cười tít mắt."],
  ["tuTien", "TIEN_BO", "Điểm hơn lần trước. Kinh mạch đã thông thêm một đoạn."],
  ["tuTien", "CO_GANG", "Tẩu hỏa nhập ma một chút thôi, không sao. Ngồi xuống điều tức rồi sửa lỗi."],
  ["tuTien", "CO_GANG", "Độ kiếp nào chẳng có lôi kiếp. Câu sai chính là lôi kiếp nhỏ."],
  ["tuTien", "CO_GANG", "Thất bại là mẹ thành công. Mở Sổ tay, luyện lại công pháp."],
  ["tuTien", "LUYEN_XONG", "Một lần bế quan ngắn. Công lực tăng thêm một phần."],
  ["tuTien", "LUYEN_XONG", "Luyện đề mỗi ngày, như luyện khí mỗi sáng."],
  ["tuTien", "KHAC_PHUC", "Tâm ma đã bị trảm! Lỗi cũ không còn quấy nhiễu."],
  ["tuTien", "KHAC_PHUC", "Sửa được lỗi xưa, đạo tâm thêm một tầng sáng."],
  ["tuTien", "LEN_CAP", "Đột phá thành công! Bổn tọa nay đã là {nhanVat}."],
  ["tuTien", "LEN_CAP", "Thiên địa chấn động, {nhanVat} xuất thế!"],
  ["tuTien", "CHON", "Đạo hữu, từ nay ta cùng ngươi tu luyện."],
  ["tuTien", "CHON", "Con đường tu tiên dài vạn dặm. Bước đầu tiên là một đề thi."],
  ["phiHanhGia", "CHAO", "Trạm mặt đất gọi {ten}! Sẵn sàng cho nhiệm vụ hôm nay chưa?"],
  ["phiHanhGia", "CHAO", "Tên lửa nào cũng cần nhiên liệu. Nhiên liệu của mình là đề {ten} làm."],
  ["phiHanhGia", "CHAO", "Còn {xpCon} XP nữa là mình lên {capSau}. Đếm ngược thôi!"],
  ["phiHanhGia", "CHAO", "Vũ trụ rộng lắm, nhưng bắt đầu bằng một bài tập nhỏ."],
  ["phiHanhGia", "DAT_MUC_TIEU", "Hạ cánh an toàn đúng tọa độ mục tiêu! Nhiệm vụ hoàn thành."],
  ["phiHanhGia", "DAT_MUC_TIEU", "Houston, chúng ta có… một điểm số đẹp!"],
  ["phiHanhGia", "TIEN_BO", "Quỹ đạo đi lên! Điểm cao hơn lần phóng trước."],
  ["phiHanhGia", "TIEN_BO", "Vận tốc tiến bộ đang tăng. Gia tốc dương nha."],
  ["phiHanhGia", "CO_GANG", "Phóng thử nào cũng có lúc trục trặc. Mình rút kinh nghiệm rồi phóng tiếp."],
  ["phiHanhGia", "CO_GANG", "Mất tín hiệu một chút thôi. Mở Sổ tay để dò lại đường bay."],
  ["phiHanhGia", "CO_GANG", "Phi hành gia nào cũng tập đi tập lại hàng trăm lần. {ten} cũng vậy."],
  ["phiHanhGia", "LUYEN_XONG", "Thêm một chuyến bay huấn luyện. Kỹ năng lái đã tốt hơn."],
  ["phiHanhGia", "LUYEN_XONG", "Luyện tập trong mô phỏng để bay thật cho chuẩn."],
  ["phiHanhGia", "KHAC_PHUC", "Đã sửa xong lỗi động cơ! Lần sau bay êm ru."],
  ["phiHanhGia", "KHAC_PHUC", "Một trục trặc cũ vừa được khắc phục. Sẵn sàng cất cánh."],
  ["phiHanhGia", "LEN_CAP", "Thăng hạng! Giờ mình là {nhanVat}."],
  ["phiHanhGia", "LEN_CAP", "Nhiệm vụ mới mở khóa: {nhanVat}. Đi thôi {ten}!"],
  ["phiHanhGia", "CHON", "Học viên báo danh! Mình cùng {ten} bay xa nhé."],
  ["phiHanhGia", "CHON", "Đội bay đã đủ người. {ten} là chỉ huy, mình là phi hành gia."],
  ["luongTu", "CHAO", "Chào {ten}! Mình là hạt nhỏ thôi, nhưng mình có tiềm năng cực lớn."],
  ["luongTu", "CHAO", "Hạt cơ bản ghép lại thành vũ trụ. Câu dễ ghép lại thành điểm mười."],
  ["luongTu", "CHAO", "Còn {xpCon} XP nữa là mình thành {capSau}. Tương tác mạnh lên nào!"],
  ["luongTu", "CHAO", "Theo nguyên lý bất định, không ai biết trước điểm của {ten}. Nhưng làm đề thì chắc chắn lên."],
  ["luongTu", "DAT_MUC_TIEU", "Đạt mục tiêu! Xác suất thành công vừa sụp về 100%."],
  ["luongTu", "DAT_MUC_TIEU", "Mục tiêu đã đo được và nó là: ĐẠT."],
  ["luongTu", "TIEN_BO", "Năng lượng tăng một mức lượng tử! Điểm lên rồi."],
  ["luongTu", "TIEN_BO", "Nhảy lên mức năng lượng cao hơn rồi nha {ten}."],
  ["luongTu", "CO_GANG", "Electron cũng phải nhảy nhiều lần mới lên được mức cao. Từ từ thôi."],
  ["luongTu", "CO_GANG", "Chưa đúng thì sửa. Vật lý hiện đại cũng sửa vật lý cổ điển mà."],
  ["luongTu", "CO_GANG", "Hôm nay hơi hỗn loạn như plasma. Mở Sổ tay để sắp xếp lại."],
  ["luongTu", "LUYEN_XONG", "Thêm một va chạm hạt thành công. Dữ liệu đã ghi nhận."],
  ["luongTu", "LUYEN_XONG", "Mỗi đề luyện là một lần thí nghiệm. Kết quả: {ten} giỏi hơn."],
  ["luongTu", "KHAC_PHUC", "Phản hạt của lỗi sai vừa xuất hiện. Hủy cặp thành công!"],
  ["luongTu", "KHAC_PHUC", "Lỗi cũ đã phân rã hoàn toàn. Chu kỳ bán rã: một lần sửa."],
  ["luongTu", "LEN_CAP", "Hợp hạch thành công! Mình là {nhanVat} rồi."],
  ["luongTu", "LEN_CAP", "Từ quark nhỏ xíu giờ thành {nhanVat}. Vũ trụ học cũng phải gật gù."],
  ["luongTu", "CHON", "Một hạt quark nhỏ xin chào {ten}. Ghép mình lại bằng thật nhiều đề nhé."],
  ["luongTu", "CHON", "Mình nhỏ hơn cả nguyên tử, nhưng sẽ lớn thành cả vũ trụ."],
  ["nangLuong", "CHAO", "Pin đang yếu… {ten} sạc cho mình bằng một đề nhé!"],
  ["nangLuong", "CHAO", "Năng lượng không tự sinh ra. Nó đến từ việc {ten} làm đề."],
  ["nangLuong", "CHAO", "Còn {xpCon} XP nữa là mình nâng cấp thành {capSau}. Công suất tăng!"],
  ["nangLuong", "CHAO", "Bật công tắc học tập thôi {ten} ơi."],
  ["nangLuong", "DAT_MUC_TIEU", "Đạt mục tiêu! Đèn báo xanh, hệ thống chạy hết công suất."],
  ["nangLuong", "DAT_MUC_TIEU", "Hiệu suất 100%. Không hao phí một chút nào."],
  ["nangLuong", "TIEN_BO", "Công suất tăng rồi! Điểm cao hơn lần trước."],
  ["nangLuong", "TIEN_BO", "Điện áp tiến bộ đang lên đều. Ổn định lắm."],
  ["nangLuong", "CO_GANG", "Hơi sụt áp chút thôi. Sạc lại bằng Sổ tay là chạy tiếp."],
  ["nangLuong", "CO_GANG", "Năng lượng không mất đi, chỉ chuyển từ câu sai sang bài học."],
  ["nangLuong", "CO_GANG", "Mạch hở ở vài câu. Mình nối lại từng câu nhé."],
  ["nangLuong", "LUYEN_XONG", "Sạc thêm một vạch pin. Cảm ơn {ten}!"],
  ["nangLuong", "LUYEN_XONG", "Đề luyện xong, dòng điện kiến thức chạy đều."],
  ["nangLuong", "KHAC_PHUC", "Sửa xong chỗ chập mạch! Lỗi cũ không còn gây đoản mạch nữa."],
  ["nangLuong", "KHAC_PHUC", "Câu sai cũ đã được nối dây lại. Đèn sáng rồi."],
  ["nangLuong", "LEN_CAP", "Nâng cấp thành công: {nhanVat}! Công suất cực mạnh."],
  ["nangLuong", "LEN_CAP", "Từ pin tiểu đến {nhanVat}. Đúng là định luật bảo toàn… nỗ lực."],
  ["nangLuong", "CHON", "Pin tiểu xin chào! {ten} sạc mình mỗi ngày nhé."],
  ["nangLuong", "CHON", "Mình sẽ biến công sức của {ten} thành năng lượng."],
  ["tocDo", "CHAO", "Lên xe thôi {ten}! Hôm nay chạy một đề nhé."],
  ["tocDo", "CHAO", "Đường đến điểm cao không có kẹt xe, chỉ cần đạp đều."],
  ["tocDo", "CHAO", "Còn {xpCon} XP nữa là đổi xe thành {capSau}. Tăng tốc!"],
  ["tocDo", "CHAO", "Chậm mà chắc vẫn hơn nhanh mà ẩu. Nhưng nhanh mà chắc thì đỉnh."],
  ["tocDo", "DAT_MUC_TIEU", "Về đích đúng mục tiêu! Cúp vàng thuộc về {ten}."],
  ["tocDo", "DAT_MUC_TIEU", "Đạt mục tiêu với vận tốc ánh sáng!"],
  ["tocDo", "TIEN_BO", "Tăng tốc rồi! Điểm vượt lần trước."],
  ["tocDo", "TIEN_BO", "Gia tốc dương, quãng đường tiến bộ ngày càng dài."],
  ["tocDo", "CO_GANG", "Phanh gấp chút thôi, không sao. Kiểm tra xe rồi chạy tiếp."],
  ["tocDo", "CO_GANG", "Thủng lốp ở vài câu. Vá lại trong Sổ tay là chạy ngon."],
  ["tocDo", "CO_GANG", "Đường đua dài lắm. Một khúc cua khó không quyết định cả chặng."],
  ["tocDo", "LUYEN_XONG", "Thêm một vòng chạy thử. Tay lái đã cứng hơn."],
  ["tocDo", "LUYEN_XONG", "Luyện đều như chạy đều, về đích không mệt."],
  ["tocDo", "KHAC_PHUC", "Ổ gà cũ đã được lấp! Lần sau chạy qua êm ru."],
  ["tocDo", "KHAC_PHUC", "Lỗi cũ bị bỏ lại phía sau, xa tít tắp."],
  ["tocDo", "LEN_CAP", "Đổi xe mới: {nhanVat}! Tốc độ tăng vọt."],
  ["tocDo", "LEN_CAP", "Lên đời {nhanVat}. Chạy nhanh hơn, xa hơn!"],
  ["tocDo", "CHON", "Chiếc xe đạp này sẽ thành cỗ máy thời gian, nếu {ten} chăm đạp."],
  ["tocDo", "CHON", "Lên xe với mình nào {ten}. Đích đến là điểm cao!"],
  ["meo", "CHAO", "Meo. Trước khi mở hộp, {ten} vừa học vừa chưa học. Mở ra đi!"],
  ["meo", "CHAO", "Mình đang ngủ và đang thức cùng lúc. Còn {ten} thì nên làm đề."],
  ["meo", "CHAO", "Còn {xpCon} XP nữa là mình thành {capSau}. Meo meo!"],
  ["meo", "CHAO", "Meo~ Một đề thôi, rồi mình cho {ten} xoa đầu."],
  ["meo", "DAT_MUC_TIEU", "Mở hộp ra: mục tiêu ĐẠT. Hàm sóng sụp đổ đúng ý {ten}!"],
  ["meo", "DAT_MUC_TIEU", "Meo! Đạt mục tiêu rồi, thưởng mình một hạt pate nha."],
  ["meo", "TIEN_BO", "Meo~ Điểm cao hơn lần trước. Mình vẫy đuôi tự hào."],
  ["meo", "TIEN_BO", "Đo lần này thấy {ten} giỏi hơn lần trước. Kết quả chắc chắn."],
  ["meo", "CO_GANG", "Meo… mèo ngã chín lần vẫn đứng dậy. {ten} cũng vậy."],
  ["meo", "CO_GANG", "Câu sai giống cuộn len rối. Mình gỡ từng sợi trong Sổ tay nhé."],
  ["meo", "CO_GANG", "Không sao đâu. Mình nằm cạnh {ten} xem lại câu sai."],
  ["meo", "LUYEN_XONG", "Meo! Một đề luyện nữa, mình duỗi mình thật dài."],
  ["meo", "LUYEN_XONG", "Luyện xong rồi, giờ mình được ngủ trưa chưa?"],
  ["meo", "KHAC_PHUC", "Meo! Lỗi cũ bị mình vồ mất rồi."],
  ["meo", "KHAC_PHUC", "Câu sai đã ra khỏi hộp và biến mất. Kỳ diệu chưa?"],
  ["meo", "LEN_CAP", "Meo meo! Mình tiến hóa thành {nhanVat} rồi."],
  ["meo", "LEN_CAP", "Một cái hộp mới, một mình mới: {nhanVat}!"],
  ["meo", "CHON", "Meo. Mình chọn {ten} làm sen rồi đó."],
  ["meo", "CHON", "Hộp đã mở: có một bạn mèo đồng hành. Chào {ten}!"]
];

/* =====================================================================
 *  PHA 13: BẠN ĐỒNG HÀNH A — NHÓM HỌC (giáo viên duyệt 10/12/2026, Q1–Q8 theo đề xuất)
 *  Nhóm 2–4 bạn (em tự lập bằng mã mời cùng lớp, hoặc giáo viên xếp). Lửa nhóm: ngày có ≥ ⌈n/2⌉ bạn học (ô h
 *  trong lichHoc của Pha 12); lỡ ≤ CHUOI_LO ngày vẫn giữ, nhóm không có thẻ. Mục tiêu tuần chung; đạt thì
 *  mỗi bạn có góp được NHOM_XP_TUAN (ngoài trần ngày). Cổ vũ bằng 4 câu có sẵn. Bạn trong nhóm KHÔNG thấy
 *  điểm, XP, chuỗi cá nhân, câu sai của nhau. Thành viên lưu ở cột `nhom` của ThanhTich.
 * ===================================================================== */
var NHOM_TEN = ['Lực hấp dẫn', 'Photon', 'Lượng tử', 'Hạt nhân', 'Sóng dừng', 'Cảm ứng từ', 'Quang điện', 'Con lắc đơn',
  'Con lắc lò xo', 'Electron', 'Proton', 'Neutron', 'Từ trường', 'Điện trường', 'Giao thoa', 'Nhiễu xạ', 'Quang phổ',
  'Động lượng', 'Năng lượng', 'Gia tốc', 'Quán tính', 'Tia laser', 'Siêu dẫn', 'Plasma', 'Hạt quark', 'Thiên hà',
  'Lỗ đen', 'Tinh vân', 'Sao neutron', 'Vũ trụ'];
var NHOM_MA_CHU = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // không có 0 O 1 I L
var NHOM_TOI_DA = 4;
var NHOM_HE_SO = { NGAY: 3, BAI: 4, SUA: 6 };
var NHOM_LOAI_TEN = { NGAY: 'ngày học', BAI: 'bài làm nghiêm túc', SUA: 'câu sửa trong Sổ tay' };
var COVU_LOAI = { COLEN: '💪 Cố lên!', GIULUA: '🔥 Giữ lửa nhé!', LAMDE: '📝 Làm đề nhanh đi', HOCCUNG: '🤝 Học cùng nhau nha' };
var COVU_NGAY = 3;          // lượt cổ vũ mỗi em mỗi ngày
var COVU_HAN = 3;           // cổ vũ chưa xem hiện ở trang chủ tối đa 3 ngày
var NHOM_SAI_MA = 10;       // số lần nhập sai mã mời tối đa mỗi giờ
var NHOM_MOC = [3, 7, 14, 30, 60, 100];
var NHOM_OFF = 'Nhóm học đang tắt.';

function nhomOn_() {
  if (!thanhTichOn_()) return false;
  var v = str_(getSetting_('CHO_NHOM'));
  return v === '' || yes_(v);
}
function nhomTuLapOn_() { var v = str_(getSetting_('NHOM_TU_LAP')); return v === '' || yes_(v); }
function nhomXp_() { return nhacSo_('NHOM_XP_TUAN', 30, 0, 200); }

/** Bộ đếm tuần của em (cột tuanNhom), đã chuyển tuần/ngày theo `now`. */
function nhomTn_(row, now) {
  var t = parseJson_(row && row.tuanNhom, null);
  if (!t || typeof t !== 'object' || Array.isArray(t)) t = {};
  var wk = xpWeek_(now), today = dayOf_(now), pw = xpPrevWeek_(wk);
  var n = function (x) { return Math.max(0, Math.round(num_(x))) || 0; };
  var tr = t.truoc && typeof t.truoc === 'object' ? { tuan: str_(t.truoc.tuan), ngay: n(t.truoc.ngay), bai: n(t.truoc.bai), sua: n(t.truoc.sua) } : null;
  var o = {
    tuan: str_(t.tuan), ngay: n(t.ngay), bai: n(t.bai), sua: n(t.sua), d: str_(t.d), dBai: n(t.dBai), dSua: n(t.dSua),
    truoc: tr, nhan: Array.isArray(t.nhan) ? t.nhan.map(str_).filter(String).slice(-4) : []
  };
  if (o.tuan !== wk) {
    o.truoc = o.tuan === pw ? { tuan: o.tuan, ngay: o.ngay, bai: o.bai, sua: o.sua } : (tr && tr.tuan === pw ? tr : null);
    o.tuan = wk; o.ngay = 0; o.bai = 0; o.sua = 0;
  }
  if (o.d !== today) { o.d = today; o.dBai = 0; o.dSua = 0; }
  return o;
}
function nhomTnCo_(tn) { return !!(tn && (tn.ngay || tn.bai || tn.sua || tn.truoc || tn.nhan.length)); }
/** Số đếm loại `loai` của tuần `wk` (tuần này hoặc tuần trước). */
function nhomTnTuan_(tn, wk, loai) {
  var k = String(loai || 'NGAY').toLowerCase();
  if (tn.tuan === wk) return tn[k] || 0;
  if (tn.truoc && tn.truoc.tuan === wk) return tn.truoc[k] || 0;
  return 0;
}

/** Ngữ cảnh đọc: nhóm, thành viên (học sinh đang hoạt động), hàng ThanhTich. */
function nhomCtx_(fresh) {
  var o = fresh ? { fresh: true } : null;
  var hs = {}, coHs = {};
  readTable_('HocSinh').forEach(function (x) { if (!x.id) return; coHs[x.id] = 1; if (x.trangThai !== 'KHOA') hs[x.id] = x; });
  var nhom = readTable_('Nhom', o), byId = {}, soCho = {};
  nhom.forEach(function (g) { if (str_(g.id)) byId[str_(g.id)] = g; });
  var of = {}, mem = {}, row = {};
  readTable_('ThanhTich', o).forEach(function (r) {
    var sid = str_(r.studentId), gid = str_(r.nhom);
    if (!sid) return;
    row[sid] = r;
    if (gid && coHs[sid] && byId[gid]) soCho[gid] = (soCho[gid] || 0) + 1; // em bị khóa vẫn giữ chỗ trong nhóm
    if (!gid || !hs[sid] || !byId[gid]) return;
    of[sid] = gid;
    (mem[gid] = mem[gid] || []).push(r);
  });
  Object.keys(mem).forEach(function (gid) {
    mem[gid].sort(function (a, b) { return String(hs[a.studentId].hoTen).localeCompare(String(hs[b.studentId].hoTen), 'vi'); });
  });
  return { hs: hs, nhom: nhom, byId: byId, of: of, mem: mem, row: row, soCho: soCho };
}

/** Lửa nhóm, KHÔNG ghi. lichOf(m) → lịch của bạn m (cho phép thay lịch của chính em chưa lưu). */
function nhomLua_(g, mems, now, lichOf) {
  var n = mems.length, can = Math.max(1, Math.ceil(n / 2)), today = dayOf_(now), nghi = chuoiNghi_();
  var lich = mems.map(function (m) { return lichOf ? lichOf(m) : chuoiParse_(m).lich; });
  var dem = function (d) { return lich.filter(function (l) { return l[d] === 'h'; }).length; };
  var so0 = Math.max(0, Math.round(num_(g.chuoi))) || 0, so = so0;
  var max = Math.max(so, Math.round(num_(g.chuoiMax)) || 0), ngay0 = chuoiNgay_(g.ngayDat), ngayDat = ngay0;
  var batDau = nvAddDays_(today, -(CHUOI_LICH_GIU - 1));
  var tao = timeOf_(g.taoLuc) ? dayOf_(timeOf_(g.taoLuc)) : '';
  if (tao > batDau) batDau = tao;
  var tu = ngayDat && ngayDat >= batDau ? nvAddDays_(ngayDat, 1) : batDau;
  var doiNgay = chuoiNgay_(g.doiNgay); // đổi thành viên: ngày trước đó đã chốt theo nhóm cũ, không tính lại theo nhóm mới
  if (doiNgay && doiNgay > tu) tu = doiNgay;
  if (n >= 2) {
    for (var d = tu; d <= today; d = nvAddDays_(d, 1)) {
      if (dem(d) < can) continue;
      so = ngayDat && chuoiLo_(ngayDat, d, nghi) <= CHUOI_LO ? so + 1 : 1;
      ngayDat = d;
      if (so > max) max = so;
    }
  }
  var lo = ngayDat && ngayDat < today ? chuoiLo_(ngayDat, today, nghi) : 0;
  var tat = !!ngayDat && lo > CHUOI_LO;
  return {
    so: tat ? 0 : so, soLuu: so, max: max, ngayDat: ngayDat, n: n, can: can, homNay: dem(today), datHomNay: ngayDat === today,
    tat: tat, cuoi: !tat && !!ngayDat && ngayDat !== today && lo === CHUOI_LO, doi: ngayDat !== ngay0 || so !== so0 || max !== (Math.round(num_(g.chuoiMax)) || 0)
  };
}
/**
 * Trong khóa: lưu lửa nhóm đã tính (để chuỗi dài hơn 42 ngày và ngày cũ giữ nguyên khi đổi thành viên).
 * doiBan = sắp đổi thành viên: ghi ngày đổi (lửa tính tiếp từ hôm nay theo nhóm mới) và chốt "đã đạt" mục tiêu tuần.
 */
function nhomChot_(g, mems, now, doiBan, lichOf, them) {
  if (!g) return null;
  mems = mems || [];
  var lua = nhomLua_(g, mems, now, lichOf), today = dayOf_(now);
  var o = lua.doi ? { chuoi: lua.soLuu, chuoiMax: lua.max, ngayDat: lua.ngayDat } : {};
  if (doiBan && chuoiNgay_(g.doiNgay) !== today) o.doiNgay = today;
  if (Object.keys(o).length) {
    o.capNhat = fmtDateTime_(new Date(now));
    updateRow_('Nhom', g._row, o, 'id', g.id);
    Object.assign(g, o);
  }
  if (doiBan) {
    var wk = xpWeek_(now), pw = xpPrevWeek_(wk);
    if (mems.length >= 2) nhomDat_(g, mems, wk, now, true);
    var dTruoc = nhomDat_(g, mems, pw, now, true);
    if (!dTruoc.dat && !dTruoc.mt.dong) { // khép tuần trước: bạn mới mang số tuần trước sang không làm nhóm "đạt" lùi (kiểm thử N-KT1)
      var dg = nhomMtGon_(dTruoc.mt); dg.dong = 1;
      nhomGhiMt_(g, dg, now);
    }
  }
  if (doiBan && mems.length >= 2) {
    var mt = nhomMucTieu_(g, mems.length, wk);
    if (them && !mt.chon && !mt.dat && nhomTienDo_(mems, wk, mt.loai, now) > 0) { // nhóm đã bắt đầu tuần: bạn mới vào không làm mức mặc định tăng
      var rec = nhomMtGon_(mt); rec.macDinh = 1;
      nhomGhiMt_(g, rec, now);
    }
  }
  return lua;
}

/** Thầy chốt 11/12: tuần nhóm được lập thì mức tính theo số ngày còn lại (làm tròn lên). Trả số ngày tính (7 = cả tuần). */
function nhomNgayTinh_(g, wk) {
  var t = timeOf_(g && g.taoLuc);
  if (!t || xpWeek_(t) !== wk) return 7;
  return Math.max(1, 7 - nvDaysBetween_(wk, dayOf_(t)));
}
function nhomMuc_(g, loai, n, wk) {
  var d = nhomNgayTinh_(g, wk), m = NHOM_HE_SO[loai] * n;
  return d >= 7 ? m : Math.max(1, Math.ceil(m * d / 7));
}
/** Mục tiêu của tuần wk: đã chọn, hoặc mặc định NGAY theo số bạn hiện tại. */
function nhomMucTieu_(g, n, wk) {
  var mt = parseJson_(g && g.mucTieu, null);
  var ok = function (x) { return x && typeof x === 'object' && NHOM_HE_SO[x.loai] && num_(x.muc) > 0; };
  var ra = function (x) { return { tuan: wk, loai: x.loai, muc: Math.round(num_(x.muc)), n: Math.round(num_(x.n)) || n, chon: !x.macDinh, dat: chuoiNgay_(x.dat), dong: !!x.dong }; };
  if (ok(mt) && str_(mt.tuan) === wk) return ra(mt);
  if (mt && ok(mt.truoc) && str_(mt.truoc.tuan) === wk) return ra(mt.truoc);
  return { tuan: wk, loai: 'NGAY', muc: nhomMuc_(g, 'NGAY', n, wk), n: n, chon: false, dat: '', dong: false };
}
/** Bản ghi mục tiêu tuần (bỏ `truoc`). */
function nhomMtGon_(x) {
  var o = { tuan: str_(x.tuan), loai: x.loai, muc: x.muc, n: x.n };
  if (x.macDinh || x.chon === false) o.macDinh = 1;
  if (str_(x.dat)) o.dat = str_(x.dat);
  if (x.dong) o.dong = 1;
  return o;
}
/** Trong khóa: ghi mục tiêu tuần w (tuần này / tuần trước) vào ô mucTieu, giữ bản ghi tuần kia. */
function nhomGhiMt_(g, rec, now) {
  var cu = parseJson_(g.mucTieu, null), wk = xpWeek_(now), pw = xpPrevWeek_(wk), moi;
  if (!cu || typeof cu !== 'object' || Array.isArray(cu)) cu = {};
  var tuanNay = str_(cu.tuan) === wk ? nhomMtGon_(cu) : null;
  var truoc = str_(cu.tuan) === pw ? nhomMtGon_(cu) : (cu.truoc && str_(cu.truoc.tuan) === pw ? nhomMtGon_(cu.truoc) : null);
  if (rec.tuan === wk) tuanNay = rec; else truoc = rec;
  if (tuanNay) { moi = tuanNay; moi.truoc = truoc; } else moi = truoc;
  var v = moi ? JSON.stringify(moi) : '';
  updateRow_('Nhom', g._row, { mucTieu: v, capNhat: fmtDateTime_(new Date(now)) }, 'id', g.id);
  g.mucTieu = v;
}
/**
 * Nhóm đã đạt mục tiêu tuần w chưa. Đạt rồi thì giữ (ghi ngày đạt khi `ghi`), để bạn rời / bạn mới vào không làm mất thưởng.
 * tnOf(m) cho phép thay bộ đếm chưa lưu của chính em. Trả { mt, tong, dat }.
 */
function nhomDat_(g, mems, w, now, ghi, tnOf) {
  var mt = nhomMucTieu_(g, mems.length, w);
  var tong = nhomTienDo_(mems, w, mt.loai, now, tnOf);
  if (mt.dat) return { mt: mt, tong: tong, dat: true };
  if (mt.dong) return { mt: mt, tong: tong, dat: false }; // tuần đã qua, đã đổi thành viên: không tính lùi theo bạn mới
  if (mems.length < 2 || tong < mt.muc) return { mt: mt, tong: tong, dat: false };
  if (ghi) {
    var rec = nhomMtGon_(mt);
    rec.dat = dayOf_(now);
    nhomGhiMt_(g, rec, now);
    mt.dat = rec.dat;
  }
  return { mt: mt, tong: tong, dat: true };
}
/** Tổng tiến độ tuần wk của nhóm (bạn hiện tại). tnOf(m) cho phép thay bộ đếm chưa lưu của chính em. */
function nhomTienDo_(mems, wk, loai, now, tnOf) {
  return mems.reduce(function (t, m) { return t + nhomTnTuan_(tnOf ? tnOf(m) : nhomTn_(m, now), wk, loai); }, 0);
}

/** Trong khóa: nhận thưởng mục tiêu tuần (tuần này / tuần trước) nếu nhóm đạt và em có góp. Đổi s; trả [{tuan, xp, loai, muc, tong}]. */
function nhomNhan_(sid, s, ctx, now, ghi) {
  var gid = ctx.of[sid], g = gid && ctx.byId[gid], mems = gid ? ctx.mem[gid] || [] : [];
  if (!g || mems.length < 2) return [];
  var wk = xpWeek_(now), out = [];
  var tnOf = function (m) { return str_(m.studentId) === sid ? s.tn : nhomTn_(m, now); };
  [wk, xpPrevWeek_(wk)].forEach(function (w) {
    var d = nhomDat_(g, mems, w, now, ghi, tnOf), mt = d.mt, tong = d.tong; // "đạt" ghi trước, kể cả khi em không nhận
    if (!d.dat || s.tn.nhan.indexOf(w) >= 0) return;
    if (!(nhomTnTuan_(s.tn, w, mt.loai) > 0)) return; // không góp thì không nhận (chống "ăn theo")
    var xp = nhomXp_();
    s.tn.nhan = s.tn.nhan.concat([w]).slice(-4);
    if (xp > 0) { s.xp += xp; s.xpNgay += xp; s.xpTuan += xp; s.dem._nvxp = (num_(s.dem._nvxp) || 0) + xp; } // ngoài trần ngày như XP nhiệm vụ
    out.push({ tuan: w, xp: xp, loai: mt.loai, muc: mt.muc, tong: tong, gid: gid });
  });
  return out;
}

/** Trong khóa của xpAward_: đếm tuần + thưởng; trả { doi, thuong, view } (view chỉ khi em đang ở nhóm ≥ 2 bạn). */
function nhomDem_(sid, s, passed, opts, chRes, now, dup) {
  var tn = s.tn || (s.tn = nhomTn_(null, now)), doi = false;
  if (chRes && chRes.moi) { tn.ngay += 1; doi = true; }
  // thầy chốt 11/12 (khách hàng Pha 13): mục tiêu "Bài" chỉ đếm bài được XP nộp đề / làm xong đề luyện (đúng từ 1/3, còn lượt XP)
  var baiTinh = !!opts.hoc && !dup && (passed || []).some(function (e) { return e.ma === 'NOP' || e.ma === 'LUYEN'; });
  if (baiTinh) { tn.bai += 1; tn.dBai += 1; doi = true; }
  var sua = (passed || []).filter(function (e) { return e.ma === 'KHAC_PHUC'; }).length;
  if (sua) { tn.sua += sua; tn.dSua += sua; doi = true; }
  if (!nhomOn_()) return { doi: doi, thuong: [], view: null };
  var ctx = nhomCtx_(false), gid = ctx.of[sid];
  if (!gid || (ctx.mem[gid] || []).length < 2) return { doi: doi, thuong: [], view: null };
  var thuong = nhomNhan_(sid, s, ctx, now, true);
  if (thuong.length) doi = true;
  var g = ctx.byId[gid], mems = ctx.mem[gid], wk = xpWeek_(now);
  var mt = nhomMucTieu_(g, mems.length, wk);
  var lichOf = function (m) { return str_(m.studentId) === sid ? s.ch.lich : chuoiParse_(m).lich; };
  var lua = nhomLua_(g, mems, now, lichOf);
  if (lua.doi) { try { nhomChot_(g, mems, now, false, lichOf); } catch (e) { /* lần sau chốt */ } } // ngày đạt lưu ngay, không chờ ai mở thẻ Nhóm
  var view = {
    ten: str_(g.ten), n: mems.length, homNay: lua.homNay, can: lua.can, lua: lua.so, datHomNay: lua.datHomNay,
    loai: mt.loai, muc: mt.muc, tienDo: nhomTienDo_(mems, wk, mt.loai, now, function (m) { return str_(m.studentId) === sid ? s.tn : nhomTn_(m, now); }),
    hocMoi: !!(chRes && chRes.moi), thuong: thuong.map(function (x) { return { xp: x.xp, loai: x.loai, muc: x.muc, tuanTruoc: x.tuan !== wk }; })
  };
  // khách hàng Pha 13: nhóm đạt lúc em đang làm bài, em đã nhận +30 trước đó (ví dụ khi trang chủ tải) → trang kết quả nói rõ
  view.dat = !!mt.dat || view.tienDo >= mt.muc;
  view.daNhan = view.dat && !thuong.some(function (x) { return x.tuan === wk; }) && s.tn.nhan.indexOf(wk) >= 0 ? nhomXp_() : 0;
  view.tang = (view.loai === 'NGAY' && chRes && chRes.moi) || (view.loai === 'BAI' && baiTinh) || (view.loai === 'SUA' && sua > 0);
  if (!view.hocMoi && !view.tang && !thuong.length) view = null; // bài không đổi gì của nhóm: không hiện dòng nhóm
  return { doi: doi, thuong: thuong, view: view };
}

/** Trang chủ (xpSummary_): tóm tắt nhóm + nhận thưởng tuần nếu có. Lỗi → null. */
function nhomTomTat_(st, s0, now) {
  if (!nhomOn_()) return null;
  var ctx = nhomCtx_(false), gid = ctx.of[st.id];
  if (!gid) return null;
  var g = ctx.byId[gid], mems = ctx.mem[gid] || [];
  var out = { nhom: { id: gid, ten: str_(g.ten), n: mems.length } };
  if (mems.length >= 2) {
    var lua = nhomLua_(g, mems, now);
    out.nhom.homNay = lua.homNay; out.nhom.can = lua.can; out.nhom.lua = lua.so;
    if (lua.cuoi && !lua.datHomNay && lua.so > 0) out.nhom.cuoi = dayOf_(now); // thầy chốt 11/12: ngày cuối giữ lửa nhóm → ô thông báo trang chủ
    var thu = JSON.parse(JSON.stringify(s0)), s1 = s0;
    if (nhomNhan_(st.id, thu, ctx, now).length) { // kiểm trước ngoài khóa; nhận thật trong khóa
      var got = withLock_(function () {
        var c2 = nhomCtx_(true), row = c2.row[st.id] || null, s = xpState_(row, now);
        var r = nhomNhan_(st.id, s, c2, now, true);
        if (!r.length) return null;
        xpSave_(st.id, row, s, now);
        appendRows_('NhatKyXP', r.map(function (x) {
          return { luc: fmtDateTime_(new Date(now)), studentId: st.id, ma: 'NHOM_TUAN', nguon: 'NHOM:' + x.gid + ':' + x.tuan, xp: x.xp, ghiChu: 'mục tiêu tuần ' + x.tong + '/' + x.muc };
        }));
        return s;
      }, 3000);
      if (got) { s1 = got; out.moiNhan = true; }
    }
    // thưởng đã nhận tuần này / tuần trước: trang chủ báo tới khi em bấm × (giao diện nhớ theo tuần) — cổ vũ chiếm ô thì vẫn thấy sau
    var wk = xpWeek_(now);
    var ds = s1.tn.nhan.filter(function (w) { return w === wk || w === xpPrevWeek_(wk); }).map(function (w) {
      var mt = nhomMucTieu_(g, mems.length, w);
      return { tuan: w, xp: nhomXp_(), loai: mt.loai, muc: mt.muc, tuanTruoc: w !== wk };
    });
    if (ds.length) out.thuong = ds.reverse();
  }
  return out;
}

/* ---------- cổ vũ ---------- */
function coVuRows_(fresh) { return readTable_('CoVu', fresh ? { fresh: true } : null); }
/** Cổ vũ chưa xem gửi cho em (3 ngày gần nhất), gộp: { ids, tu:[tên], loai, cau }. */
function coVuMoi_(st, now) {
  if (!nhomOn_()) return null;
  var han = now - COVU_HAN * 86400000, hs = {};
  activeStudents_().forEach(function (x) { hs[x.id] = x; });
  var ds = coVuRows_().filter(function (r) { return str_(r.den) === st.id && !str_(r.daXem) && timeOf_(r.luc) >= han; });
  if (!ds.length) return null;
  ds.sort(function (a, b) { return timeOf_(b.luc) - timeOf_(a.luc); });
  var tu = [];
  ds.forEach(function (r) { var h = hs[str_(r.tu)]; var t = h ? nhacTen_(h.hoTen) : ''; if (t && tu.indexOf(t) < 0) tu.push(t); });
  return { ids: ds.map(function (r) { return str_(r.id); }), tu: tu, loai: str_(ds[0].loai), cau: COVU_LOAI[str_(ds[0].loai)] || '' };
}

/* ---------- học sinh ---------- */
function nhomCan_(st) {
  if (!nhomOn_()) throw new Error(NHOM_OFF);
  return st;
}
function nhomMaMoi_(nhom) {
  var co = {};
  nhom.forEach(function (g) { co[str_(g.ma)] = 1; });
  for (var k = 0; k < 50; k++) {
    var m = '';
    for (var i = 0; i < 6; i++) m += NHOM_MA_CHU.charAt(Math.floor(Math.random() * NHOM_MA_CHU.length));
    if (!co[m]) return m;
  }
  throw new Error('Chưa tạo được mã mời, thử lại.');
}
/** Ghi cột nhóm của một em (thêm hàng ThanhTich nếu em chưa có). */
function nhomGhiTT_(ctx, sid, obj) {
  var r = ctx.row[sid];
  obj.capNhat = fmtDateTime_(new Date());
  if (r) { updateRow_('ThanhTich', r._row, obj, 'studentId', sid); Object.assign(r, obj); }
  else { var o = Object.assign({ studentId: sid }, obj); appendRows_('ThanhTich', [o]); ctx.row[sid] = o; }
}
/** Ghi cột `nhom` của nhiều em một lượt (một lần ghi cột + một lần thêm hàng). ds: { sid: gid hoặc '' }. */
function nhomGhiCot_(ctx, ds) {
  var sids = Object.keys(ds);
  if (!sids.length) return;
  var sh = sheet_('ThanhTich'), header = headerOf_(sh);
  var cS = header.indexOf(labelOf_('ThanhTich', 'studentId')), cN = header.indexOf(labelOf_('ThanhTich', 'nhom')), cC = header.indexOf(labelOf_('ThanhTich', 'capNhat'));
  var last = sh.getLastRow(), luc = fmtDateTime_(new Date()), con = {};
  sids.forEach(function (sid) { con[sid] = 1; });
  if (last >= 2) {
    var vals = sh.getRange(2, 1, last - 1, header.length).getValues(), sua = false;
    var colN = vals.map(function (r) { return [r[cN]]; }), colC = vals.map(function (r) { return [r[cC]]; });
    vals.forEach(function (r, i) {
      var sid = str_(cell_(r[cS]));
      if (!con[sid]) return;
      delete con[sid];
      colN[i][0] = ds[sid]; colC[i][0] = luc; sua = true;
    });
    if (sua) {
      sh.getRange(2, cN + 1, colN.length, 1).setValues(colN);
      sh.getRange(2, cC + 1, colC.length, 1).setValues(colC);
    }
  }
  var them = Object.keys(con).map(function (sid) { return { studentId: sid, nhom: ds[sid], capNhat: luc }; });
  if (them.length) appendRows_('ThanhTich', them);
  afterWrite_('ThanhTich');
  sids.forEach(function (sid) { if (ctx.row[sid]) ctx.row[sid].nhom = ds[sid]; });
}
function nhomXoaNhom_(g) { deleteRows_('Nhom', [g._row], 'id', [g.id]); }

/** Thẻ Nhóm của em. */
function nhomView_(st, ctx, now) {
  var gid = ctx.of[st.id];
  var tenDung = {};
  ctx.nhom.forEach(function (g) { if (str_(g.lop) === str_(st.lop)) tenDung[str_(g.ten)] = 1; });
  var base = { tuLap: nhomTuLapOn_(), toiDa: NHOM_TOI_DA, heSo: NHOM_HE_SO, loaiTen: NHOM_LOAI_TEN, covuLoai: COVU_LOAI, thuong: nhomXp_() };
  if (!gid) {
    return Object.assign(base, { coNhom: false, tenDs: NHOM_TEN.map(function (t) { return { ten: t, dung: !!tenDung[t] }; }) });
  }
  var g = ctx.byId[gid], mems = ctx.mem[gid] || [], wk = xpWeek_(now), today = dayOf_(now);
  var lua = nhomLua_(g, mems, now);
  var dt = nhomDat_(g, mems, wk, now, false), mt = dt.mt, tienDo = dt.tong;
  var cv = coVuRows_().filter(function (r) { return str_(r.nhom) === gid && timeOf_(r.luc) >= now - 7 * 86400000; });
  var cvHomNay = cv.filter(function (r) { return str_(r.tu) === st.id && dayOf_(timeOf_(r.luc)) === today; });
  var ten = function (sid) { var h = ctx.hs[sid]; return h ? nhacTen_(h.hoTen) : ''; };
  var hhBat = false;
  try { hhBat = hhOn_(); } catch (eHh) { hhBat = false; }
  var ban = mems.map(function (m) {
    var sid = str_(m.studentId), lich = chuoiParse_(m).lich, tn = nhomTn_(m, now);
    var o = {
      id: sid, ten: ten(sid), toi: sid === st.id, nhanVat: str_(m.nhanVat), cap: xpLevel_(Math.max(0, num_(m.xp))),
      homNay: lich[today] === 'h', gop: nhomTnTuan_(tn, wk, mt.loai),
      daCoVu: cvHomNay.some(function (r) { return str_(r.den) === sid; }),
      trung: hhBat ? hhTrung_(hhParse_(m.huyHieu)) : undefined // Pha 14 (Q4): chỉ huy hiệu bạn đó tự chọn trưng
    };
    return tdGan_(o, sid, m); // Pha 17: khung vàng, nền tên
  });
  var gd = [];
  mems.forEach(function (m) {
    var sid = str_(m.studentId), tn = nhomTn_(m, now);
    if (tn.dSua > 0) gd.push({ t: ten(sid) + ' sửa ' + tn.dSua + ' câu trong Sổ tay', ngay: today, k: 2 });
  });
  cv.forEach(function (r) {
    var t = timeOf_(r.luc), c = COVU_LOAI[str_(r.loai)] || '';
    gd.push({ t: ten(str_(r.tu)) + ' cổ vũ ' + ten(str_(r.den)) + ' ' + c.split(' ')[0], ngay: dayOf_(t), gio: Utilities.formatDate(new Date(t), TZ, 'HH:mm'), k: 3, ts: t });
  });
  if (lua.ngayDat && NHOM_MOC.indexOf(lua.soLuu) >= 0 && !lua.tat) gd.push({ t: 'Cả nhóm giữ lửa ' + lua.soLuu + ' ngày 🎉', ngay: lua.ngayDat, k: 0 });
  if (mems.length >= 2 && dt.dat) gd.push({ t: 'Nhóm đạt mục tiêu tuần 🎯', ngay: mt.dat || today, k: 0 });
  gd.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : (b.ts || 0) - (a.ts || 0) || a.k - b.k; });
  var tt = ctx.row[st.id];
  var conNgay = 7 - nvDaysBetween_(wk, today) - 1;
  return Object.assign(base, {
    coNhom: true, id: gid, ten: str_(g.ten), lop: str_(g.lop), ma: str_(g.ma), n: mems.length,
    lua: mems.length >= 2 ? { so: lua.so, max: lua.max, homNay: lua.homNay, can: lua.can, tat: lua.tat, cuoi: lua.cuoi, datHomNay: lua.datHomNay } : null,
    ban: ban,
    mucTieu: mems.length >= 2 ? { loai: mt.loai, muc: mt.muc, n: mt.n, ngayTinh: nhomNgayTinh_(g, wk),
      mucTheo: { NGAY: nhomMuc_(g, 'NGAY', mt.chon ? mt.n : mems.length, wk), BAI: nhomMuc_(g, 'BAI', mt.chon ? mt.n : mems.length, wk), SUA: nhomMuc_(g, 'SUA', mt.chon ? mt.n : mems.length, wk) }, tienDo: tienDo, dat: dt.dat, doiDuoc: tienDo === 0 && !dt.dat, chon: mt.chon, tuan: wk, conNgay: conNgay } : null,
    ganDay: gd.slice(0, 5).map(function (x) { return { t: x.t, ngay: x.ngay, gio: x.gio || '' }; }),
    coVuCon: Math.max(0, COVU_NGAY - cvHomNay.length),
    roiDuoc: str_(tt && tt.nhomDoi) !== wk
  });
}

function apiNhomCuaEm_(req) {
  var st = nhomCan_(requireStudent_(req));
  var now = Date.now(), ctx = nhomCtx_(false), gid = ctx.of[st.id];
  if (gid) {
    var g = ctx.byId[gid], mems = ctx.mem[gid] || [];
    if (mems.length >= 2 && nhomLua_(g, mems, now).doi) { // ngày mới đạt: chốt để chuỗi dài / đổi bạn vẫn đúng
      try { withLock_(function () { var c = nhomCtx_(true); nhomChot_(c.byId[gid], c.mem[gid] || [], now); }, 3000); ctx = nhomCtx_(false); } catch (e) { /* đọc vẫn đúng, lần sau chốt */ }
    }
  }
  return nhomView_(st, ctx, now);
}

function apiNhomTao_(req) {
  var st = nhomCan_(requireStudent_(req));
  if (!nhomTuLapOn_()) throw new Error('Thầy sẽ xếp nhóm cho em.');
  var ten = str_(req.ten);
  if (NHOM_TEN.indexOf(ten) < 0) throw new Error('Tên nhóm không có trong danh sách.');
  var now = Date.now();
  return withLock_(function () {
    var ctx = nhomCtx_(true);
    if (ctx.of[st.id]) throw new Error('Em đang ở một nhóm. Rời nhóm trước khi tạo nhóm mới.');
    if (ctx.nhom.some(function (g) { return str_(g.lop) === str_(st.lop) && str_(g.ten) === ten; })) throw new Error('Lớp em đã có nhóm "' + ten + '". Chọn tên khác nhé.');
    var g = { id: 'G' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36), ten: ten, lop: str_(st.lop), ma: nhomMaMoi_(ctx.nhom),
      taoLuc: fmtDateTime_(new Date(now)), taoBoi: st.id, chuoi: 0, chuoiMax: 0, ngayDat: '', mucTieu: '', capNhat: fmtDateTime_(new Date(now)), doiNgay: dayOf_(now) };
    appendRows_('Nhom', [g]);
    nhomGhiTT_(ctx, st.id, { nhom: g.id });
    hhNhom_(ctx, st.id, function (h, mo) { mo('nh1'); }); // Pha 14
    return nhomView_(st, nhomCtx_(true), now);
  });
}

function apiNhomVao_(req) {
  var st = nhomCan_(requireStudent_(req));
  if (!nhomTuLapOn_()) throw new Error('Thầy sẽ xếp nhóm cho em.');
  var ma = str_(req.ma).toUpperCase().replace(/[^A-Z0-9]/g, '');
  var cache = scriptCache_(), key = 'nhsai_' + st.id, sai = cache ? num_(cache.get(key)) || 0 : 0;
  if (sai >= NHOM_SAI_MA) throw new Error('Em nhập sai mã nhiều lần. Thử lại sau một giờ.');
  var now = Date.now();
  return withLock_(function () {
    var ctx = nhomCtx_(true);
    if (ctx.of[st.id]) throw new Error('Em đang ở một nhóm. Rời nhóm trước khi vào nhóm khác.');
    var g = ma ? ctx.nhom.filter(function (x) { return str_(x.ma) === ma; })[0] : null;
    if (!g) { if (cache) cache.put(key, String(sai + 1), 3600); throw new Error('Không có nhóm nào dùng mã này. Em kiểm tra lại mã nhé.'); }
    if (str_(g.lop) !== str_(st.lop)) throw new Error('Nhóm này của lớp khác. Em chỉ vào được nhóm cùng lớp.');
    var mems = ctx.mem[str_(g.id)] || [];
    if ((ctx.soCho[str_(g.id)] || 0) >= NHOM_TOI_DA) throw new Error('Nhóm đã đủ ' + NHOM_TOI_DA + ' bạn.');
    nhomChot_(g, mems, now, true, null, true); // ngày cũ giữ nguyên theo nhóm cũ; mức mặc định không tăng
    nhomGhiTT_(ctx, st.id, { nhom: str_(g.id) });
    hhNhom_(ctx, st.id, function (h, mo) { mo('nh1'); }); // Pha 14
    return nhomView_(st, nhomCtx_(true), now);
  });
}

function apiNhomRoi_(req) {
  var st = nhomCan_(requireStudent_(req));
  var now = Date.now(), wk = xpWeek_(now);
  return withLock_(function () {
    var ctx = nhomCtx_(true), gid = ctx.of[st.id];
    if (!gid) throw new Error('Em chưa ở nhóm nào.');
    var tt = ctx.row[st.id];
    if (str_(tt && tt.nhomDoi) === wk) throw new Error('Tuần này em đã đổi nhóm một lần. Tuần sau em rời được.');
    var g = ctx.byId[gid], mems = ctx.mem[gid] || [];
    nhomChot_(g, mems, now, true);
    nhomGhiTT_(ctx, st.id, { nhom: '', nhomDoi: wk });
    if (mems.length <= 1) nhomXoaNhom_(g);
    return nhomView_(st, nhomCtx_(true), now);
  });
}

function apiNhomDoiMa_(req) {
  var st = nhomCan_(requireStudent_(req));
  var now = Date.now();
  return withLock_(function () {
    var ctx = nhomCtx_(true), gid = ctx.of[st.id];
    if (!gid) throw new Error('Em chưa ở nhóm nào.');
    var g = ctx.byId[gid];
    updateRow_('Nhom', g._row, { ma: nhomMaMoi_(ctx.nhom), capNhat: fmtDateTime_(new Date(now)) }, 'id', g.id);
    return nhomView_(st, nhomCtx_(true), now);
  });
}

/** Đặt mục tiêu tuần wk cho nhóm (giữ mục tiêu tuần trước ở `truoc`). */
function nhomDatMucTieu_(g, loai, n, wk) {
  var cu = parseJson_(g.mucTieu, null), truoc = null;
  if (cu && typeof cu === 'object') {
    if (str_(cu.tuan) === xpPrevWeek_(wk)) truoc = nhomMtGon_(cu);
    else if (cu.truoc && str_(cu.truoc.tuan) === xpPrevWeek_(wk)) truoc = nhomMtGon_(cu.truoc);
  }
  var mt = { tuan: wk, loai: loai, muc: nhomMuc_(g, loai, n, wk), n: n, truoc: truoc };
  updateRow_('Nhom', g._row, { mucTieu: JSON.stringify(mt), capNhat: fmtDateTime_(new Date()) }, 'id', g.id);
  return mt;
}

function apiNhomMucTieu_(req) {
  var st = nhomCan_(requireStudent_(req));
  var loai = str_(req.loai);
  if (!NHOM_HE_SO[loai]) throw new Error('Loại mục tiêu không hợp lệ.');
  var now = Date.now(), wk = xpWeek_(now);
  return withLock_(function () {
    var ctx = nhomCtx_(true), gid = ctx.of[st.id];
    if (!gid) throw new Error('Em chưa ở nhóm nào.');
    var g = ctx.byId[gid], mems = ctx.mem[gid] || [];
    if (mems.length < 2) throw new Error('Nhóm cần ít nhất 2 bạn mới có mục tiêu tuần.');
    var cur = nhomMucTieu_(g, mems.length, wk), batDau = cur.dat || nhomTienDo_(mems, wk, cur.loai, now) > 0;
    if (cur.loai === loai && (cur.chon || batDau)) return nhomView_(st, ctx, now); // chọn lại đúng loại đang có: không đổi mức (kiểm thử G-KT1)
    if (batDau) throw new Error('Nhóm đã bắt đầu làm mục tiêu tuần này. Thứ Hai tuần sau chọn lại nhé.');
    nhomDatMucTieu_(g, loai, cur.chon ? cur.n : mems.length, wk);
    return nhomView_(st, nhomCtx_(true), now);
  });
}

function apiNhomCoVu_(req) {
  var st = nhomCan_(requireStudent_(req));
  var den = str_(req.den), loai = str_(req.loai);
  if (!COVU_LOAI[loai]) throw new Error('Câu cổ vũ không hợp lệ.');
  var now = Date.now(), today = dayOf_(now);
  return withLock_(function () {
    var ctx = nhomCtx_(true), gid = ctx.of[st.id];
    if (!gid || ctx.of[den] !== gid) throw new Error('Em chỉ cổ vũ được bạn cùng nhóm.');
    if (den === st.id) throw new Error('Em không tự cổ vũ mình được.');
    var homNay = coVuRows_(true).filter(function (r) { return str_(r.tu) === st.id && dayOf_(timeOf_(r.luc)) === today; });
    if (homNay.length >= COVU_NGAY) throw new Error('Hôm nay em đã cổ vũ đủ ' + COVU_NGAY + ' lượt. Mai cổ vũ tiếp nhé.');
    if (homNay.some(function (r) { return str_(r.den) === den; })) throw new Error('Hôm nay em đã cổ vũ bạn này rồi.');
    coVuDon_(now);
    appendRows_('CoVu', [{ id: 'C' + now.toString(36) + Math.floor(Math.random() * 46656).toString(36), luc: fmtDateTime_(new Date(now)), tu: st.id, den: den, nhom: gid, loai: loai, daXem: '' }]);
    hhNhom_(ctx, st.id, function (h) { hhInc_(h.dem, 'cv'); }); // Pha 14: Người truyền lửa
    return nhomView_(st, nhomCtx_(true), now);
  });
}

/** Trong khóa: xóa cổ vũ cũ hơn 30 ngày ở đầu trang tính (các hàng liền nhau), khi đã có từ 20 hàng như vậy. */
function coVuDon_(now) {
  var ds = coVuRows_(true), han = now - 30 * 86400000, cu = [];
  for (var i = 0; i < ds.length; i++) { var t = timeOf_(ds[i].luc); if (!t || t >= han || ds[i]._row !== i + 2) break; cu.push(ds[i]); }
  if (cu.length < 20) return;
  var sh = sheet_('CoVu'), cId = headerOf_(sh).indexOf(labelOf_('CoVu', 'id')) + 1;
  if (str_(cell_(sh.getRange(cu[cu.length - 1]._row, cId).getValues()[0][0])) !== str_(cu[cu.length - 1].id)) return; // trang tính vừa đổi: để lần sau
  sh.deleteRows(2, cu.length);
  afterWrite_('CoVu');
}

function apiCoVuDaXem_(req) {
  var st = requireStudent_(req);
  var ids = (Array.isArray(req.ids) ? req.ids : []).map(str_).filter(String).slice(0, 50);
  if (!ids.length) return true;
  return withLock_(function () {
    var luc = fmtDateTime_(new Date());
    coVuRows_(true).forEach(function (r) {
      if (ids.indexOf(str_(r.id)) >= 0 && str_(r.den) === st.id && !str_(r.daXem)) updateRow_('CoVu', r._row, { daXem: luc }, 'id', r.id);
    });
    return true;
  });
}

/* ---------- giáo viên ---------- */
function nhomTomGv_(g, ctx, now) {
  var gid = str_(g.id), mems = ctx.mem[gid] || [], wk = xpWeek_(now);
  var lua = nhomLua_(g, mems, now), mt = nhomMucTieu_(g, mems.length, wk);
  return {
    id: gid, ten: str_(g.ten), lop: str_(g.lop), ma: str_(g.ma), taoBoi: str_(g.taoBoi) === 'GV' ? 'GV' : 'HS',
    ban: mems.map(function (m) { var h = ctx.hs[str_(m.studentId)]; return { id: str_(m.studentId), hoTen: h ? h.hoTen : '', lop: h ? str_(h.lop) : '' }; }),
    khoa: Math.max(0, (ctx.soCho[gid] || 0) - mems.length), // em bị khóa tài khoản vẫn giữ chỗ (kiểm thử G-KT3)
    lua: mems.length >= 2 ? { so: lua.so, homNay: lua.homNay, can: lua.can, n: lua.n, tat: lua.tat } : null,
    mucTieu: mems.length >= 2 ? { loai: mt.loai, muc: mt.muc, tienDo: nhomTienDo_(mems, wk, mt.loai, now) } : null
  };
}
function apiAdminNhomList_(req) {
  requireTeacher_(req);
  var lop = str_(req.lop), now = Date.now(), ctx = nhomCtx_(false);
  var ds = ctx.nhom.filter(function (g) { return str_(g.id) && (!lop || str_(g.lop) === lop); })
    .map(function (g) { return nhomTomGv_(g, ctx, now); })
    .sort(function (a, b) { return a.lop.localeCompare(b.lop) || a.ten.localeCompare(b.ten, 'vi'); });
  var chua = Object.keys(ctx.hs).map(function (k) { return ctx.hs[k]; })
    .filter(function (h) { return !ctx.of[h.id] && (!lop || str_(h.lop) === lop); })
    .map(function (h) { return { id: h.id, hoTen: h.hoTen, lop: str_(h.lop) }; })
    .sort(function (a, b) { return String(a.hoTen).localeCompare(String(b.hoTen), 'vi'); });
  return { nhom: ds, chuaNhom: chua, tenDs: NHOM_TEN, toiDa: NHOM_TOI_DA, bat: nhomOn_(), tuLap: nhomTuLapOn_() };
}

/** Trong khóa: đặt thành viên của nhóm g đúng bằng `ids` (chuyển em từ nhóm khác, bỏ em không còn trong danh sách). */
function nhomDatBan_(ctx, g, ids, now) {
  var gid = str_(g.id), cu = (ctx.mem[gid] || []).map(function (m) { return str_(m.studentId); });
  var dong = {}; // nhóm bị ảnh hưởng: chốt lửa trước khi đổi
  dong[gid] = 1;
  ids.forEach(function (sid) { if (ctx.of[sid] && ctx.of[sid] !== gid) dong[ctx.of[sid]] = 1; });
  Object.keys(dong).forEach(function (k) { if (ctx.byId[k]) nhomChot_(ctx.byId[k], ctx.mem[k] || [], now, true, null, k === gid && ids.length > cu.length); });
  var ghi = {};
  cu.forEach(function (sid) { if (ids.indexOf(sid) < 0) ghi[sid] = ''; });
  ids.forEach(function (sid) { if (ctx.of[sid] !== gid) ghi[sid] = gid; });
  nhomGhiCot_(ctx, ghi);
  // nhóm khác bị lấy hết bạn → xóa
  Object.keys(dong).forEach(function (k) {
    if (k === gid || !ctx.byId[k]) return;
    var con = (ctx.mem[k] || []).filter(function (m) { return ids.indexOf(str_(m.studentId)) < 0; });
    if (!con.length) nhomXoaNhom_(nhomCtx_(true).byId[k]);
  });
}

function apiAdminNhomLuu_(req) {
  requireTeacher_(req);
  var id = str_(req.id), ten = str_(req.ten), lop = str_(req.lop);
  var ids = (Array.isArray(req.ids) ? req.ids : []).map(str_).filter(String);
  ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; });
  if (NHOM_TEN.indexOf(ten) < 0) throw new Error('Tên nhóm không có trong danh sách.');
  if (!ids.length) throw new Error('Nhóm cần ít nhất 1 em. Muốn bỏ nhóm thì bấm "Xóa nhóm".');
  if (ids.length > NHOM_TOI_DA) throw new Error('Nhóm tối đa ' + NHOM_TOI_DA + ' em.');
  var now = Date.now();
  return withLock_(function () {
    var ctx = nhomCtx_(true);
    ids.forEach(function (sid) { if (!ctx.hs[sid]) throw new Error('Không tìm thấy học sinh ' + sid + '.'); });
    var g = id ? ctx.byId[id] : null;
    if (id && !g) throw new Error('Không tìm thấy nhóm.');
    if (!lop) lop = g ? str_(g.lop) : str_(ctx.hs[ids[0]].lop);
    if (ctx.nhom.some(function (x) { return str_(x.lop) === lop && str_(x.ten) === ten && str_(x.id) !== id; })) throw new Error('Lớp ' + lop + ' đã có nhóm "' + ten + '".');
    if (g) {
      var khoa = (ctx.soCho[id] || 0) - (ctx.mem[id] || []).length; // em bị khóa tài khoản vẫn giữ chỗ
      if (khoa > 0 && ids.length + khoa > NHOM_TOI_DA) throw new Error('Nhóm còn ' + khoa + ' em đang bị khóa tài khoản giữ chỗ, nên chỉ thêm được tối đa ' + (NHOM_TOI_DA - khoa) + ' em.');
    }
    if (!g) {
      g = { id: 'G' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36), ten: ten, lop: lop, ma: nhomMaMoi_(ctx.nhom),
        taoLuc: fmtDateTime_(new Date(now)), taoBoi: 'GV', chuoi: 0, chuoiMax: 0, ngayDat: '', mucTieu: '', capNhat: fmtDateTime_(new Date(now)), doiNgay: dayOf_(now) };
      appendRows_('Nhom', [g]);
      ctx = nhomCtx_(true); g = ctx.byId[g.id];
    } else if (str_(g.ten) !== ten || str_(g.lop) !== lop) {
      updateRow_('Nhom', g._row, { ten: ten, lop: lop, capNhat: fmtDateTime_(new Date(now)) }, 'id', g.id);
    }
    nhomDatBan_(ctx, g, ids, now);
    return apiAdminNhomListNoAuth_(lop, now);
  });
}
function apiAdminNhomListNoAuth_(lop, now) {
  var ctx = nhomCtx_(true);
  return { nhom: ctx.nhom.filter(function (g) { return str_(g.id) && (!lop || str_(g.lop) === lop); }).map(function (g) { return nhomTomGv_(g, ctx, now); }) };
}

function apiAdminNhomXoa_(req) {
  requireTeacher_(req);
  var id = str_(req.id);
  return withLock_(function () {
    var ctx = nhomCtx_(true), g = ctx.byId[id];
    if (!g) throw new Error('Không tìm thấy nhóm.');
    var ghi = {};
    Object.keys(ctx.row).forEach(function (sid) { if (str_(ctx.row[sid].nhom) === id) ghi[sid] = ''; }); // cả em bị khóa
    nhomGhiCot_(ctx, ghi);
    nhomXoaNhom_(nhomCtx_(true).byId[id]);
    return true;
  });
}

function apiAdminNhomDoiMa_(req) {
  requireTeacher_(req);
  var id = str_(req.id);
  return withLock_(function () {
    var ctx = nhomCtx_(true), g = ctx.byId[id];
    if (!g) throw new Error('Không tìm thấy nhóm.');
    var ma = nhomMaMoi_(ctx.nhom);
    updateRow_('Nhom', g._row, { ma: ma, capNhat: fmtDateTime_(new Date()) }, 'id', g.id);
    return { ma: ma };
  });
}

/** Chia n em thành nhóm 3–4 (n = 5 → 3 + 2; không có nhóm 1 bạn). */
function nhomChia_(n) {
  if (n < 2) return [];
  var k = Math.ceil(n / NHOM_TOI_DA), out = [];
  for (var i = 0; i < k; i++) out.push(Math.floor(n / k) + (i < n % k ? 1 : 0));
  return out;
}
function apiAdminNhomXep_(req) {
  requireTeacher_(req);
  var lop = str_(req.lop);
  if (!lop) throw new Error('Chọn một lớp để xếp nhóm.');
  var now = Date.now();
  return withLock_(function () {
    var ctx = nhomCtx_(true);
    var chua = Object.keys(ctx.hs).map(function (k) { return ctx.hs[k]; }).filter(function (h) { return !ctx.of[h.id] && str_(h.lop) === lop; });
    if (chua.length < 2) throw new Error('Cần ít nhất 2 em chưa có nhóm để xếp.');
    for (var i = chua.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = chua[i]; chua[i] = chua[j]; chua[j] = t; }
    var dung = {};
    ctx.nhom.forEach(function (g) { if (str_(g.lop) === lop) dung[str_(g.ten)] = 1; });
    var ten = NHOM_TEN.filter(function (t) { return !dung[t]; });
    var co = nhomChia_(chua.length);
    if (co.length > ten.length) throw new Error('Lớp ' + lop + ' không còn đủ tên nhóm trong danh sách.');
    var maCo = ctx.nhom.slice(), moi = [], p = 0;
    co.forEach(function (sz, k) {
      var g = { id: 'G' + now.toString(36) + k.toString(36) + Math.floor(Math.random() * 1296).toString(36), ten: ten[k], lop: lop, ma: nhomMaMoi_(maCo),
        taoLuc: fmtDateTime_(new Date(now)), taoBoi: 'GV', chuoi: 0, chuoiMax: 0, ngayDat: '', mucTieu: '', capNhat: fmtDateTime_(new Date(now)), doiNgay: dayOf_(now) };
      maCo.push(g); moi.push({ g: g, ids: chua.slice(p, p + sz).map(function (h) { return h.id; }) }); p += sz;
    });
    appendRows_('Nhom', moi.map(function (x) { return x.g; }));
    var ghi = {};
    moi.forEach(function (x) { x.ids.forEach(function (sid) { ghi[sid] = x.g.id; }); });
    nhomGhiCot_(ctx, ghi);
    return { taoMoi: moi.length, soEm: chua.length, nhom: apiAdminNhomListNoAuth_(lop, now).nhom };
  });
}

/* =====================================================================
 *  PHA 14 — HUY HIỆU CÔNG KHAI VÀ ẨN (docs/spec/pha-14-huy-hieu.md, thầy duyệt 15/12/2026)
 *  Huy hiệu không cộng XP, không ảnh hưởng điểm thật (Q1). Lưu ở cột ThanhTich.huyHieu (JSON).
 *  Trang tính HuyHieu: thầy sửa biểu tượng, tên, mô tả, tắt từng huy hiệu (Q6); điều kiện mở nằm trong code.
 *  Xét trong khóa và cùng lần ghi của xpAward_ (bài nộp không ghi thêm hàng). Công tắc tắt vẫn ghi âm thầm (như XP Pha 10).
 * ===================================================================== */
var HH_BO = [
  ['de', '📝', 'Làm đề'], ['diem', '📈', 'Điểm và tiến bộ'], ['phan', '🧩', 'Ba phần đề'], ['so', '📓', 'Sổ tay và sửa lỗi'],
  ['chuong', '📖', 'Chương'], ['chuoi', '🔥', 'Chuỗi ngày'], ['nv', '✅', 'Nhiệm vụ'], ['nhom', '👥', 'Nhóm học'],
  ['nvat', '🌟', 'Bạn đồng hành'], ['nr', '🏁', 'Về đích'], ['tt', '🎯', 'Thử thách'], ['an', '🗝️', 'Kho báu ẩn']
];
// [mã, bộ, biểu tượng, tên, cách mở, hạng, bộ đếm, ngưỡng, gợi ý khi chưa mở (chỉ huy hiệu ẩn)]
var HH_DS = [
  ['de1', 'de', '🌱', 'Bước chân đầu tiên', 'Nộp bài làm nghiêm túc đầu tiên (đề thi hoặc luyện tập)', 'thuong', 'bai', 1],
  ['de10', 'de', '📝', 'Mười đề trong tay', '10 bài làm nghiêm túc', 'thuong', 'bai', 10],
  ['de50', 'de', '📚', 'Năm mươi đề', '50 bài làm nghiêm túc', 'hiem', 'bai', 50],
  ['de100', 'de', '🏛️', 'Trăm đề thành tài', '100 bài làm nghiêm túc', 'quy', 'bai', 100],
  ['thi10', 'de', '🎓', 'Mười đề thi', '10 bài thi (đề của thầy) làm nghiêm túc', 'thuong', 'thi', 10],
  ['that1', 'de', '⏱️', 'Thi như thật', 'Một đề thi từ 40 phút: trả lời mọi câu, dùng từ 80% thời gian', 'thuong', 'that', 1],
  ['that5', 'de', '🪑', 'Năm lần như thật', '5 lần "Thi như thật"', 'hiem', 'that', 5],
  ['yen5', 'de', '🧘', 'Ngồi yên như phòng thi', '5 bài thi liền nhau không rời trang lần nào', 'hiem', 'yenL', 5],
  ['lamlai', 'de', '🔂', 'Sai đâu sửa đó', 'Làm lại một đề thi, lượt sau hơn lượt đầu từ 1,5 điểm', 'hiem'],
  ['nhanh10', 'de', '🏃', 'Mười đề nhanh', 'Xong 10 đề nhanh 10 phút', 'thuong', 'nhanh', 10],
  ['khampha', 'de', '🧭', 'Nhà thám hiểm', 'Làm câu thuộc 5 chương khác nhau', 'thuong', 'chuong', 5],
  ['mt1', 'diem', '🎯', 'Có hẹn với mục tiêu', 'Lần đầu đạt mục tiêu điểm (mục tiêu không thấp hơn mức sàn)', 'thuong', 'mt', 1],
  ['mt5', 'diem', '🎯', 'Nói là làm', 'Đạt mục tiêu điểm 5 lần', 'hiem', 'mt', 5],
  ['mt3', 'diem', '🏹', 'Ba phát trúng ba', 'Đạt mục tiêu ở 3 bài thi liền nhau', 'quy', 'mtL', 3],
  ['bac3', 'diem', '🪜', 'Bậc thang', 'Điểm tăng ở 3 bài thi liền nhau', 'hiem', 'tang', 3],
  ['vuot', 'diem', '🚀', 'Vượt bóng mình', 'Bài thi cao hơn điểm cao nhất trước đây của em từ 1 điểm', 'hiem'],
  ['d7', 'diem', '🥉', 'Chạm mốc 7', 'Một đề thi đủ (từ 20 câu) đạt từ 7 điểm', 'thuong'],
  ['d8', 'diem', '🥈', 'Chạm mốc 8', 'Một đề thi đủ đạt từ 8 điểm', 'hiem'],
  ['d9', 'diem', '🥇', 'Chín phẩy', 'Một đề thi đủ đạt từ 9 điểm', 'quy'],
  ['d10', 'diem', '💯', 'Điểm 10 tròn trĩnh', 'Một đề thi đủ đạt 10 điểm', 'quy'],
  ['on7', 'diem', '⚖️', 'Phong độ ổn định', '5 bài thi đủ liền nhau đều từ 7 điểm', 'quy', 'on7L', 5],
  ['p1het', 'phan', '🅰️', 'Phần I gọn gàng', 'Đúng hết Phần I của một đề thi (từ 12 câu Phần I)', 'hiem'],
  ['p2a', 'phan', '✔️', 'Đúng sai rạch ròi', 'Lần đầu đúng đủ 4 ý của một câu Phần II', 'thuong'],
  ['p2het', 'phan', '🀄', 'Bốn câu bốn điểm', 'Đúng đủ 4 ý mọi câu Phần II của một đề thi (từ 4 câu)', 'quy'],
  ['p3het', 'phan', '✍️', 'Phần III không trượt phát nào', 'Đúng hết Phần III của một đề thi (từ 4 câu)', 'quy'],
  ['p3_20', 'phan', '🔢', 'Tay tính chắc', 'Tổng cộng 20 câu Phần III đúng', 'thuong', 'p3', 20],
  ['p3_100', 'phan', '🧮', 'Máy tính sống', 'Tổng cộng 100 câu Phần III đúng', 'hiem', 'p3', 100],
  ['vd10', 'phan', '🧠', 'Vận dụng thành thạo', 'Tổng cộng 10 câu mức Vận dụng / Vận dụng cao đúng', 'thuong', 'vd', 10],
  ['vd50', 'phan', '🛰️', 'Vận dụng bậc thầy', 'Tổng cộng 50 câu Vận dụng / Vận dụng cao đúng', 'hiem', 'vd', 50],
  ['vdc1', 'phan', '💎', 'Viên kim cương đầu tiên', 'Câu Vận dụng cao đúng đầu tiên', 'hiem', 'vdc', 1],
  ['vdc10', 'phan', '👑', 'Mười viên kim cương', '10 câu Vận dụng cao đúng', 'quy', 'vdc', 10],
  ['pl10', 'so', '🔍', 'Nhìn thẳng vào lỗi', 'Phân loại lỗi cho 10 câu sai', 'thuong', 'pl', 10],
  ['gc10', 'so', '✏️', 'Ghi chú có tâm', '10 ghi chú lỗi hợp lệ (từ 3 từ khác nhau)', 'thuong', 'gc', 10],
  ['gc50', 'so', '📒', 'Sổ tay dày dặn', '50 ghi chú lỗi hợp lệ', 'hiem', 'gc', 50],
  ['kp1', 'so', '🩹', 'Vá lỗi đầu tiên', 'Khắc phục câu sai đầu tiên (đúng 2 lần ở 2 ngày khác nhau)', 'thuong', 'kp', 1],
  ['kp25', 'so', '🛠️', 'Thợ sửa lỗi', 'Khắc phục 25 câu', 'hiem', 'kp', 25],
  ['kp100', 'so', '🏗️', 'Kỹ sư sửa lỗi', 'Khắc phục 100 câu', 'quy', 'kp', 100],
  ['dekp5', 'so', '🧾', 'Năm đề khắc phục', 'Xong 5 đề khắc phục', 'thuong', 'dekp', 5],
  ['kpct', 'so', '🧪', 'Công thức nằm lòng', 'Khắc phục 10 câu lỗi "Nhớ nhầm công thức"', 'hiem', 'kp_CONG_THUC', 10],
  ['kpdd', 'so', '🎫', 'Đọc đề như soát vé', 'Khắc phục 10 câu lỗi "Đọc sai đề / bỏ sót dữ kiện"', 'hiem', 'kp_DOC_DE', 10],
  ['kptt', 'so', '➗', 'Tính đâu chắc đó', 'Khắc phục 10 câu lỗi "Tính toán / quên đổi đơn vị"', 'hiem', 'kp_TINH_TOAN', 10],
  ['kpsot', 'so', '🧷', 'Không sót một ai', 'Khắc phục 10 câu lỗi "Sót ý / sót câu"', 'hiem', 'kp_SOT', 10],
  ['kphong', 'so', '🧱', 'Lấp hổng kiến thức', 'Khắc phục 10 câu lỗi "Chưa biết làm"', 'hiem', 'kp_HONG_KT', 10],
  ['sach', 'so', '🧹', 'Sạch lỗi ngoo', 'Một chương từng có từ 5 câu "Sai ngoo", nay không còn câu Sai ngoo nào chưa khắc phục', 'quy'],
  ['c3', 'chuoi', '🔥', 'Nhóm lửa', 'Chuỗi 3 ngày học', 'thuong', 'chuoiMax', 3],
  ['c7', 'chuoi', '📆', 'Bảy ngày không tắt', 'Chuỗi 7 ngày học', 'thuong', 'chuoiMax', 7],
  ['c21', 'chuoi', '🏅', '21 ngày thành nếp', 'Chuỗi 21 ngày học', 'hiem', 'chuoiMax', 21],
  ['c50', 'chuoi', '🌋', 'Núi lửa không ngủ', 'Chuỗi 50 ngày học', 'quy', 'chuoiMax', 50],
  ['c100', 'chuoi', '☄️', 'Trăm ngày bền bỉ', 'Chuỗi 100 ngày học', 'quy', 'chuoiMax', 100],
  ['the1', 'chuoi', '🛡️', 'Thẻ cứu nguy', 'Thẻ giữ lửa cứu chuỗi lần đầu', 'thuong'],
  ['cuoituan', 'chuoi', '🎒', 'Cuối tuần không xả vai', 'Học cả thứ Bảy và Chủ nhật, 4 tuần liền', 'hiem', 'cuoiL', 4],
  ['thang20', 'chuoi', '🗓️', 'Tháng chăm chỉ', '20 ngày học trong một tháng', 'hiem', 'thang', 20],
  ['nv1', 'nv', '☑️', 'Việc đầu tiên', 'Xong nhiệm vụ ngày đầu tiên', 'thuong', 'nv', 1],
  ['nvngay', 'nv', '⭐', 'Ngày tròn việc', 'Xong hết nhiệm vụ của một ngày', 'thuong', 'nvNgay', 1],
  ['nv7', 'nv', '🌟', 'Bảy ngày tròn việc', '7 ngày xong hết nhiệm vụ (không cần liền)', 'hiem', 'nvNgay', 7],
  ['nv30', 'nv', '✨', 'Ba mươi ngày tròn việc', '30 ngày xong hết nhiệm vụ', 'quy', 'nvNgay', 30],
  ['nv100', 'nv', '🏵️', 'Trăm việc', 'Xong 100 nhiệm vụ', 'hiem', 'nv', 100],
  ['nh1', 'nhom', '🤝', 'Có hội có thuyền', 'Vào nhóm học lần đầu', 'thuong'],
  ['nhl7', 'nhom', '🏕️', 'Lửa nhóm bảy ngày', 'Nhóm của em giữ lửa 7 ngày', 'thuong', 'nhLua', 7],
  ['nhl30', 'nhom', '🎇', 'Lửa nhóm ba mươi ngày', 'Nhóm của em giữ lửa 30 ngày', 'quy', 'nhLua', 30],
  ['nhmt', 'nhom', '🥅', 'Cùng về đích', 'Nhóm đạt mục tiêu tuần, em có góp', 'thuong', 'nhmt', 1],
  ['nhmt4', 'nhom', '🏆', 'Bốn tuần một lòng', 'Nhóm đạt mục tiêu tuần 4 lần, lần nào em cũng góp', 'hiem', 'nhmt', 4],
  ['cv20', 'nhom', '📣', 'Người truyền lửa', 'Cổ vũ bạn 20 lượt', 'thuong', 'cv', 20],
  ['cvhoc', 'nhom', '💌', 'Được cổ vũ là học', 'Học trong ngày được bạn cổ vũ, 5 lần', 'hiem', 'cvHoc', 5],
  ['cap3', 'nvat', '🐣', 'Lớn từng ngày', 'Bạn đồng hành lên cấp 3', 'thuong', 'cap', 3],
  ['cap5', 'nvat', '🌠', 'Nửa chặng đường', 'Bạn đồng hành lên cấp 5', 'hiem', 'cap', 5],
  ['cap8', 'nvat', '🌌', 'Gần chạm đỉnh', 'Bạn đồng hành lên cấp 8', 'quy', 'cap', 8],
  ['cap10', 'nvat', '🌈', 'Đỉnh cao tiến hóa', 'Bạn đồng hành lên cấp 10', 'quy', 'cap', 10],
  // Pha 18: bộ Về đích (nước rút trước kỳ thi)
  ['nr1', 'nr', '🚦', 'Khởi động', 'Làm lượt đầu đề thi thử đầu tiên trong nước rút', 'thuong', 'tt', 1],
  ['nr4', 'nr', '💪', 'Bốn tuần bền bỉ', 'Làm lượt đầu 4 đề thi thử', 'hiem', 'tt', 4],
  ['nrUp', 'nr', '📶', 'Lên một bậc', 'Lượt đầu đề thi thử cao hơn đề thi thử trước từ 1 điểm', 'thuong'],
  ['nrLap', 'nr', '🟢', 'Lấp hổng', 'Một chương từ đỏ lên xanh trong nước rút', 'hiem'],
  ['nr14', 'nr', '📅', 'Mười bốn ngày nước rút', 'Xong hết nhiệm vụ 14 ngày trong nước rút', 'quy', 'nrNv', 14],
  ['nrDich', 'nr', '🏁', 'Về đích', 'Theo nước rút tới ngày thi và làm lượt đầu mọi đề thi thử của các tuần', 'quy'],
  // Pha 19: bộ Thử thách (không cộng XP)
  ['tt1', 'tt', '🎫', 'Tem đầu tiên', 'Đạt mục tiêu ngày học của một tháng', 'thuong', 'ttTem', 1],
  ['tt3', 'tt', '🏵️', 'Ba tháng bền bỉ', 'Đạt mục tiêu ngày học của 3 tháng (không cần liền)', 'quy', 'ttTem', 3],
  ['ttLop', 'tt', '🧩', 'Một phần của lớp', 'Góp đủ phần của em và lớp đạt mốc thử thách', 'hiem', 'ttLop', 1],
  ['ghost', 'an', '🛸', 'Người về từ cõi xa', 'Vắng từ 7 ngày rồi quay lại làm bài nghiêm túc', 'an', '', 0, 'Lâu rồi không gặp…'],
  ['dungday', 'an', '🤸', 'Ngã là đứng dậy', 'Lửa tắt rồi học lại ngay hôm sau, 3 lần', 'an', 'dungday', 3, 'Lửa tắt thì sao?'],
  ['gaclua', 'an', '🏮', 'Người gác lửa', 'Học đúng ngày cuối giữ lửa, 3 lần', 'an', 'gaclua', 3, 'Ngày cuối cùng…'],
  ['phoenix', 'an', '🔁', 'Tro tàn bùng cháy', 'Sau khi lửa tắt, dựng chuỗi mới từ 7 ngày', 'an', '', 0, 'Từ đống tro…'],
  ['newton', 'an', '🍎', 'Quả táo của Newton', 'Đúng một câu Phần III có đáp án 9,8 hoặc 9,81', 'an', '', 0, 'Một con số quen thuộc ở Phần III'],
  ['pi', 'an', '🥧', 'Ngày số Pi', 'Nộp bài nghiêm túc ngày 14/3', 'an', '', 0, 'Một ngày đặc biệt của toán học'],
  ['khaibut', 'an', '🎆', 'Khai bút đầu năm', 'Nộp bài nghiêm túc ngày 1/1', 'an', '', 0, 'Đầu năm dương lịch…'],
  ['xongdat', 'an', '🧧', 'Xông đất', 'Nộp bài nghiêm túc mùng 1 Tết', 'an', '', 0, 'Đầu năm âm lịch…'],
  ['lodang', 'an', '🙃', 'Thiên tài lơ đãng', 'Một đề: sai một câu Nhận biết nhưng đúng mọi câu Vận dụng cao (đề có từ 2 câu VDC)', 'an', '', 0, 'Câu dễ và câu khó'],
  ['lien10', 'an', '🎳', 'Bách phát bách trúng', '10 câu đúng liền nhau theo thứ tự trong một đề', 'an', '', 0, 'Một mạch không ngừng'],
  ['phut89', 'an', '⏳', 'Phút 89', 'Nộp bài thi khi còn dưới 2 phút mà vẫn đạt mục tiêu', 'an', '', 0, 'Những phút cuối cùng'],
  ['chamchac', 'an', '🐢', 'Chậm mà chắc', 'Dùng từ 90% thời gian và đúng từ 80% số câu', 'an', '', 0, 'Không vội vàng'],
  ['tiachop', 'an', '💨', 'Tia chớp', 'Đề nhanh đúng hết trong chưa tới nửa thời gian', 'an', '', 0, 'Nhanh như chớp'],
  ['thamtu', 'an', '🕵️', 'Thám tử soi lỗi', 'Báo lỗi một câu và thầy đánh dấu câu đó "Cần sửa"', 'an', '', 0, 'Đôi mắt tinh tường'],
  ['quenmat', 'an', '🔄', 'Quen mặt rồi nhé', 'Câu đã khắc phục bị sai lại, rồi em khắc phục lần nữa', 'an', '', 0, 'Gặp lại người quen'],
  ['donggio', 'an', '🕰️', 'Đúng hẹn như đồng hồ', '5 ngày liền nộp bài trong cùng khung giờ (lệch không quá 30 phút)', 'an', '', 0, 'Giờ nào việc nấy'],
  ['tamhanh', 'an', '🪐', 'Tám hành tinh', 'Trong một tuần làm câu thuộc 8 bài học khác nhau', 'an', '', 0, 'Đi khắp hệ Mặt Trời'],
  ['hotme', 'an', '🧺', 'Hốt cả mẻ', 'Mở 3 huy hiệu trong cùng một bài', 'an', '', 0, 'Một lần được nhiều'],
  ['sankho', 'an', '🔦', 'Thợ săn kho báu', 'Mở 10 huy hiệu ẩn', 'an', 'an', 10, 'Càng tìm càng thấy']
];
// Chương: 3 hạng (Q7). Mẫu tên có {chuong}; trang HuyHieu dùng mã CH_dong / CH_bac / CH_vang.
var HH_CH_HANG = [
  ['dong', '🥉', 'Đồng', 'Làm quen {chuong}', 'Đúng 20 câu của chương'],
  ['bac', '🥈', 'Bạc', 'Vững vàng {chuong}', 'Làm từ 40 câu của chương, tỉ lệ điểm từ 70%'],
  ['vang', '🥇', 'Vàng', 'Bậc thầy {chuong}', 'Làm từ 60 câu của chương, tỉ lệ điểm từ 85%, đúng từ 10 câu Vận dụng / Vận dụng cao']
];
var HH_CH = { DONG: 20, BAC_CAU: 40, BAC_TL: 70, VANG_CAU: 60, VANG_TL: 85, VANG_VD: 10, GIU: 60 };
var HH_CH_ICON = {
  'vật lí nhiệt': '🌡️', 'khí lí tưởng': '🎈', 'từ trường': '🧲', 'vật lí hạt nhân': '☢️', 'dao động': '〰️', 'sóng': '🌊',
  'điện trường': '⚡', 'dòng điện, mạch điện': '🔌', 'mở đầu': '📏', 'động học': '🏎️', 'động lực học': '🍏',
  'năng lượng, công, công suất': '🔋', 'động lượng': '🎱', 'chuyển động tròn': '🎡', 'biến dạng của vật rắn': '🪢'
};
// Bộ đếm không dựng lại được từ bài cũ (giữ khi tính lại)
var HH_DEM_GIU = ['nv', 'nvNgay', 'cv', 'cvHoc', 'dungday', 'gaclua', 'nhLua', 'nhmt', 'tt', 'nrNv', 'ttTem', 'ttLop']; // tt, nrNv: Pha 18
var HH_TINH_LAI_MAX = 300;    // tính lại: tối đa 300 bài gần nhất
var HH_MOI_MAX = 60;
var HH_TRUNG_MAX = 3;         // Q4
var HH_OFF = 'Mục Huy hiệu đang tắt.';

function hhOn_() {
  if (!thanhTichOn_()) return false;
  var v = str_(getSetting_('CHO_HUY_HIEU'));
  return v === '' || yes_(v);
}
function hhNgayTet_() { return chuoiNgay_(getSetting_('HH_NGAY_TET')) || '2027-02-06'; }

/** Đọc cột huyHieu (hỏng / thiếu → rỗng). */
function hhParse_(v) {
  var o = parseJson_(v, null);
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  var obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  var arr = function (x) { return Array.isArray(x) ? x.map(str_).filter(String) : []; };
  var co = {};
  Object.keys(obj(o.co)).forEach(function (k) { var d = chuoiNgay_(o.co[k]); if (k && d) co[k] = d; });
  var ch = {}; // kiểm thử N-KT3: bỏ mục chương hỏng (null, số, mảng)
  Object.keys(obj(o.ch)).forEach(function (k) { var c = o.ch[k]; if (k && c && typeof c === 'object' && !Array.isArray(c)) ch[k] = c; });
  return { v: 1, co: co, moi: arr(o.moi).slice(-HH_MOI_MAX), trung: arr(o.trung).slice(0, HH_TRUNG_MAX), dem: obj(o.dem), ch: ch, x: obj(o.x),
    tl: chuoiNgay_(o.tl), tlDs: arr(o.tlDs), tlXem: chuoiNgay_(o.tlXem) };
}

/** Danh mục đang dùng (mặc định trong code + sửa của thầy ở trang HuyHieu). */
function hhDanhMuc_() {
  if (MEMO_.__hhDm) return MEMO_.__hhDm;
  var sua = {};
  try { readTable_('HuyHieu').forEach(function (r) { var m = str_(r.ma); if (m && !sua[m]) sua[m] = r; }); } catch (e) { sua = {}; }
  var tat = function (r) { return !!(r && str_(r.bat) && !yes_(r.bat)); };
  var ds = HH_DS.map(function (d) {
    var r = sua[d[0]];
    return { id: d[0], bo: d[1], icon: str_(r && r.bieuTuong) || d[2], ten: str_(r && r.ten) || d[3], moTa: str_(r && r.moTa) || d[4], hang: d[5],
      dk: d[6] || '', n: d[7] || 0, goiY: d[8] || '', bat: !tat(r) };
  });
  var by = {};
  ds.forEach(function (x) { by[x.id] = x; });
  var ch = {};
  HH_CH_HANG.forEach(function (h) {
    var r = sua['CH_' + h[0]];
    var mau = str_(r && r.ten);
    ch[h[0]] = { hang: h[0], icon: str_(r && r.bieuTuong) || h[1], tenHang: h[2], mau: mau.indexOf('{chuong}') >= 0 ? mau : h[3], moTa: str_(r && r.moTa) || h[4], bat: !tat(r) };
  });
  return (MEMO_.__hhDm = { ds: ds, by: by, ch: ch });
}

/** "Chương I. Vật lí nhiệt" → "Vật lí nhiệt"; rỗng / "Khác" → ''. */
function hhTenChuong_(v) {
  var t = str_(v).replace(/^Ch[uư][oơ]ng\s*[IVXLC\d]+\s*[.:\-–]?\s*/i, '').replace(/[:|]/g, ' ').replace(/\s+/g, ' ').trim();
  return !t || t === 'Khác' || t === 'Chưa rõ chương' ? '' : t.slice(0, 60);
}
function hhLop_(lop, maKho) {
  var g = str_(lop).match(/1[0-2]/);
  if (g) return g[0];
  var m = str_(maKho).match(/^L(1[0-2])/i);
  return m ? m[1] : '';
}
function hhIconChuong_(ten) { return HH_CH_ICON[String(ten).toLowerCase()] || '📖'; }

/** Thông tin hiển thị của một mã (kể cả huy hiệu chương "CH:<tên>:<hạng>"). null nếu không có / đang tắt. */
function hhInfo_(id, all) {
  var dm = hhDanhMuc_();
  var m = String(id).match(/^CH:(.+):(dong|bac|vang)$/);
  if (m) {
    var c = dm.ch[m[2]];
    if (!c || (!c.bat && !all)) return null;
    return { id: id, icon: hhIconChuong_(m[1]), ten: c.mau.replace('{chuong}', m[1]), hang: m[2], bo: 'chuong', moTa: c.moTa };
  }
  var x = dm.by[id];
  if (!x || (!x.bat && !all)) return null;
  return { id: id, icon: x.icon, ten: x.ten, hang: x.hang, bo: x.bo, moTa: x.moTa };
}

/** Một câu đã chấm → dạng gọn để xét (g: câu chấm từ gradeOne_; q: câu hỏi gốc nếu có). */
function hhCau_(g, q) {
  q = q || {};
  var ch = hhTenChuong_(q.chuong); // soát G-1: cột Chương; Chủ đề chỉ dùng khi trùng tên một chương có trong kho
  if (!ch) { var cd = hhTenChuong_(q.chuDe || g.chuDe); if (cd && hhChKho_()[cd.toLowerCase()]) ch = hhChKho_()[cd.toLowerCase()]; }
  var max = num_(g.max);
  return {
    l: str_(g.loai), md: str_(g.mucDo || q.mucDo).toUpperCase(), c: !!g.correct, ans: !!g.answered,
    r: max > 0 ? Math.max(0, Math.min(1, num_(g.score) / max)) : 0, a: g.answer == null ? '' : String(g.answer),
    ch: ch, lop: hhLop_(q.lop, q.maKho), bai: str_(q.bai) || str_(q.chuDe) || ''
  };
}

/** Tên các chương của kho luyện tập (chữ thường → tên), để nhận Chủ đề của câu nhập tay khi nó đúng là tên chương (khách hàng Pha 14). */
function hhChKho_() {
  if (MEMO_.__hhChKho) return MEMO_.__hhChKho;
  var m = {};
  try { poolIndex_().rows.forEach(function (x) { var t = hhTenChuong_(x.chuong); if (t) m[t.toLowerCase()] = t; }); } catch (e) { m = {}; }
  return (MEMO_.__hhChKho = m);
}

/** Ghi riêng cột huyHieu (gọi trong khóa). */
function hhGhi_(sid, row, h) {
  var v = JSON.stringify(h);
  if (row) updateRow_('ThanhTich', row._row, { huyHieu: v }, 'studentId', sid);
  else appendRows_('ThanhTich', [{ studentId: sid, huyHieu: v, capNhat: fmtDateTime_(new Date()) }]);
}

/**
 * Xét huy hiệu (trong khóa). s: trạng thái xpState_ (s.hh đổi tại chỗ; s.hhDoi = true khi cần ghi).
 * o: { now, row, bai, boQua (mã bài không tính lại), chRes, nvRes, truoc, nb, soTay, thamtu, quenmat, tinhLai:false }
 * Trả { moi:[id], doi }.
 */
function hhXet_(st, s, o) {
  var h = s.hh || (s.hh = hhParse_(null));
  var now = o.now, day = dayOf_(now), dm = hhDanhMuc_();
  var truoc = JSON.stringify(h);
  var mk = function (list) {
    return function (id) {
      if (h.co[id]) return;
      if (!hhInfo_(id)) return; // thầy tắt: không mở nữa
      h.co[id] = day; list.push(id);
    };
  };
  if (!h.tl && o.tinhLai !== false) { // Q2: tính lại một lần từ dữ liệu cũ (không cộng XP, không vào "mới")
    var ds0 = [], mo0 = mk(ds0);
    hhTinhLai_(st, h, o.boQua, mo0, now);
    var nb0 = o.nb;
    if (!nb0) { try { nb0 = notebookOn_() ? nbCompute_(st) : null; } catch (eNb) { nb0 = null; } }
    var rows0 = null;
    try { rows0 = nbRows_(st); } catch (eR) { rows0 = null; }
    hhTrangThai_(st, h, s, { row: o.row, nb: nb0, soTay: rows0 }, mo0, now);
    hhKiem_(h, mo0, dm);
    hhAn_(h, mo0, dm);
    h.tl = day; h.tlDs = ds0;
  }
  var moi = [], mo = mk(moi);
  if (o.bai) hhBai_(h, o.bai, mo);
  hhSuKien_(st, h, s, o, mo, now);
  hhTrangThai_(st, h, s, o, mo, now);
  hhKiem_(h, mo, dm);
  if (o.bai && moi.length >= 3) mo('hotme');
  hhAn_(h, mo, dm);
  if (moi.length) h.moi = h.moi.concat(moi.filter(function (id) { return h.moi.indexOf(id) < 0; })).slice(-HH_MOI_MAX);
  hhGon_(h);
  var doi = JSON.stringify(h) !== truoc;
  if (doi) s.hhDoi = true;
  return { moi: moi, doi: doi };
}

/** Soát G-1: giữ ô huyHieu gọn (ô Sheet tối đa 50 000 ký tự). Bớt chương ít câu nhất (chưa có hạng nào) rồi các mục phụ. */
var HH_CH_MAX = 40, HH_DAI_MAX = 40000;
function hhGon_(h) {
  var coHang = function (k) { return HH_CH_HANG.some(function (g) { return h.co['CH:' + k + ':' + g[0]]; }); };
  var bot = function () {
    var ks = Object.keys(h.ch).filter(function (k) { return !coHang(k); });
    if (!ks.length) ks = Object.keys(h.ch);
    if (!ks.length) return false;
    ks.sort(function (a, b) { return (num_(h.ch[a].n) || 0) - (num_(h.ch[b].n) || 0); });
    delete h.ch[ks[0]];
    return true;
  };
  while (Object.keys(h.ch).length > HH_CH_MAX && bot()) { /* bớt */ }
  var i = 0;
  while (JSON.stringify(h).length > HH_DAI_MAX && i++ < 200) {
    if (Object.keys(h.ch).length > 10 && bot()) continue;
    Object.keys(h.ch).forEach(function (k) { var c = h.ch[k]; if (Array.isArray(c.g) && c.g.length > 20) c.g = c.g.slice(-20); });
    h.x = {}; h.moi = h.moi.slice(-20);
    if (JSON.stringify(h).length > HH_DAI_MAX) bot();
  }
}

function hhInc_(d, k, n) { d[k] = (num_(d[k]) || 0) + (n == null ? 1 : n); }

/** Một bài nộp. b: { kind:'thi'|'luyen', kieu, items:[hhCau_], serious, hetLuot, diem, goal, san, dur, used, roi, lanDau, t } */
function hhBai_(h, b, mo) {
  var d = h.dem, x = h.x, items = b.items || [], n = items.length;
  var thi = b.kind === 'thi' && b.serious;
  var dung = items.filter(function (i) { return i.c; }).length;
  var day = dayOf_(b.t);
  if (b.hetLuot) { // soát G-2: lượt 3 trở đi của một đề (hết XP) không đếm, không mở — trừ "làm lại tiến bộ"
    if (thi && b.lanDau != null && num_(b.diem) - num_(b.lanDau) >= 1.5 - 1e-9) mo('lamlai');
    return;
  }
  if (!b.serious) return; // kiểm thử N-KT1: bài chưa nghiêm túc không đếm, không mở huy hiệu nào (kể cả ẩn)
  if (b.serious) {
    hhInc_(d, 'bai');
    if (b.kind === 'thi') hhInc_(d, 'thi');
    if (b.kind === 'luyen' && b.kieu === 'NHANH') hhInc_(d, 'nhanh');
    if (b.kind === 'luyen' && b.kieu === 'KHAC_PHUC') hhInc_(d, 'dekp');
  }
  if (b.lapTT) return; // Pha 18 (khách hàng): làm lại đề thi thử đã xem lời giải → không vào bản đồ chương, không mở huy hiệu theo câu
  var datMT = b.goal != null && b.goal !== '' && num_(b.diem) >= num_(b.goal) - 1e-9 && num_(b.goal) >= num_(b.san) - 1e-9;
  if (thi) {
    if (b.dur >= 2400 && n && items.every(function (i) { return i.ans; }) && b.used >= b.dur * 0.8 - 1e-9) hhInc_(d, 'that');
    if (b.roi === 0) hhInc_(d, 'yenL'); else if (num_(b.roi) > 0) d.yenL = 0;
    if (b.lanDau != null && num_(b.diem) - num_(b.lanDau) >= 1.5 - 1e-9) mo('lamlai');
    if (datMT) { hhInc_(d, 'mt'); hhInc_(d, 'mtL'); } else d.mtL = 0;
    var diem = num_(b.diem);
    if (d.cuoi != null && diem > num_(d.cuoi) + 1e-9) hhInc_(d, 'tang'); else d.tang = 0;
    if (d.mx != null && diem >= num_(d.mx) + 1 - 1e-9) mo('vuot');
    d.cuoi = diem; d.mx = d.mx == null ? diem : Math.max(num_(d.mx), diem);
    if (n >= 20) {
      if (diem >= 7 - 1e-9) mo('d7');
      if (diem >= 8 - 1e-9) mo('d8');
      if (diem >= 9 - 1e-9) mo('d9');
      if (diem >= 10 - 1e-9) mo('d10');
      if (diem >= 7 - 1e-9) hhInc_(d, 'on7L'); else d.on7L = 0;
    }
    var loai = function (l) { return items.filter(function (i) { return i.l === l; }); };
    var tn = loai('TN'), ds = loai('DS'), tl = loai('TL');
    var het = function (a) { return a.every(function (i) { return i.c; }); };
    if (tn.length >= 12 && het(tn)) mo('p1het');
    if (ds.length >= 4 && het(ds)) mo('p2het');
    if (tl.length >= 4 && het(tl)) mo('p3het');
    if (b.dur > 0 && datMT && b.used <= b.dur + GRACE_SECONDS && b.dur - b.used < 120) mo('phut89');
  }
  { // (lượt 3 trở đi đã thoát ở đầu hàm)
    if (items.some(function (i) { return i.l === 'DS' && i.c; })) mo('p2a');
    var vd = items.filter(function (i) { return i.c && (i.md === 'VD' || i.md === 'VDC'); }).length;
    hhInc_(d, 'p3', items.filter(function (i) { return i.l === 'TL' && i.c; }).length);
    hhInc_(d, 'vd', vd);
    hhInc_(d, 'vdc', items.filter(function (i) { return i.c && i.md === 'VDC'; }).length);
    if (b.serious) { // Q7: chương — 60 câu gần nhất
      items.forEach(function (i) {
        if (!i.ch) return;
        var c = h.ch[i.ch];
        if (!c || typeof c !== 'object') c = h.ch[i.ch] = { d: 0, n: 0, vd: 0, g: [], l: '' };
        if (!Array.isArray(c.g)) c.g = [];
        c.n = (num_(c.n) || 0) + 1;
        if (i.c) c.d = (num_(c.d) || 0) + 1;
        if (i.c && (i.md === 'VD' || i.md === 'VDC')) c.vd = (num_(c.vd) || 0) + 1;
        c.g.push(Math.round(i.r * 100));
        if (c.g.length > HH_CH.GIU) c.g = c.g.slice(-HH_CH.GIU);
        if (i.lop && !c.l) c.l = i.lop;
      });
      d.chuong = Object.keys(h.ch).length;
      var wk = xpWeek_(b.t); // Tám hành tinh
      if (!x.tb || x.tb.w !== wk || !Array.isArray(x.tb.ds)) x.tb = { w: wk, ds: [] };
      items.forEach(function (i) { if (i.bai && x.tb.ds.indexOf(i.bai) < 0 && x.tb.ds.length < 8) x.tb.ds.push(i.bai); });
      if (x.tb.ds.length >= 8) mo('tamhanh');
    }
  }
  if (items.some(function (i) { if (i.l !== 'TL' || !i.c) return false; var v = parseNum_(i.a); return Math.abs(v - 9.8) < 1e-9 || Math.abs(v - 9.81) < 1e-9; })) mo('newton');
  var run = 0, maxRun = 0;
  items.forEach(function (i) { run = i.c ? run + 1 : 0; if (run > maxRun) maxRun = run; });
  if (maxRun >= 10) mo('lien10');
  var vdc = items.filter(function (i) { return i.md === 'VDC'; });
  if (vdc.length >= 2 && vdc.every(function (i) { return i.c; }) && items.some(function (i) { return i.md === 'NB' && !i.c; })) mo('lodang');
  if (b.serious) {
    var md = day.slice(5);
    if (md === '03-14') mo('pi');
    if (md === '01-01') mo('khaibut');
    if (day === hhNgayTet_()) mo('xongdat');
    if (b.dur > 0 && b.used >= b.dur * 0.9 - 1e-9 && n && dung >= n * 0.8 - 1e-9) mo('chamchac');
    hhGio_(h, b.t, mo);
  }
  if (b.kind === 'luyen' && b.kieu === 'NHANH' && n && dung === n && b.dur > 0 && b.used * 2 < b.dur) mo('tiachop');
}

/** Đúng hẹn như đồng hồ: 5 ngày liền có bài nộp nghiêm túc trong cùng một khung 30 phút. */
function hhGio_(h, t, mo) {
  var day = dayOf_(t), hm = Utilities.formatDate(new Date(t), TZ, 'HH:mm').split(':');
  var m = (+hm[0]) * 60 + (+hm[1]);
  var g = h.x.gio && typeof h.x.gio === 'object' && !Array.isArray(h.x.gio) ? h.x.gio : {};
  if (!Array.isArray(g[day])) g[day] = [];
  if (g[day].length < 6) g[day].push(m);
  var tu = nvAddDays_(day, -4);
  Object.keys(g).forEach(function (k) { if (k < tu || k > day) delete g[k]; });
  h.x.gio = g;
  var ngay = [0, 1, 2, 3, 4].map(function (i) { return g[nvAddDays_(day, -i)]; });
  if (ngay.some(function (a) { return !a || !a.length; })) return;
  var hit = [].concat.apply([], ngay).some(function (a0) {
    return ngay.every(function (a) { return a.some(function (v) { return v >= a0 && v <= a0 + 30; }); });
  });
  if (hit) mo('donggio');
}

/** Sự kiện chỉ có lúc xảy ra (không dựng lại được): thẻ cứu chuỗi, ngày học, nhiệm vụ, khắc phục lại. */
function hhSuKien_(st, h, s, o, mo, now) {
  var d = h.dem, today = dayOf_(now), r = o.chRes;
  if (r && r.dungThe > 0) mo('the1');
  if (r && r.moi) {
    var tr = o.truoc || {};
    if (tr.ngayHoc && nvDaysBetween_(tr.ngayHoc, today) >= 8) mo('ghost');
    if (tr.cuoi) hhInc_(d, 'gaclua');
    if (r.khepCu > 0 && s.ch && s.ch.mat && nvAddDays_(s.ch.mat.ngay, 1) === today) hhInc_(d, 'dungday');
    try {
      if (coVuRows_().some(function (c) { return str_(c.den) === st.id && dayOf_(timeOf_(c.luc)) === today; })) hhInc_(d, 'cvHoc');
    } catch (eCv) { /* bỏ qua */ }
  }
  if (o.nvRes) {
    if (o.nvRes.moiXong && o.nvRes.moiXong.length) hhInc_(d, 'nv', o.nvRes.moiXong.length);
    if (o.nvRes.duMoi) { hhInc_(d, 'nvNgay'); if (s.nv && s.nv.nr) hhInc_(d, 'nrNv'); } // Pha 18: ngày tròn việc trong nước rút
  }
  if (o.nrTT) { hhInc_(d, 'tt'); if (o.nrTT.up) mo('nrUp'); } // Pha 18: lượt đầu đề thi thử
  if (o.quenmat) mo('quenmat');
  if (o.thamtu) mo('thamtu');
}

/** Huy hiệu theo trạng thái hiện tại: chuỗi, cấp, nhóm, Sổ tay. */
function hhTrangThai_(st, h, s, o, mo, now) {
  var d = h.dem, x = h.x, today = dayOf_(now), c = s.ch || {};
  d.chuoiMax = Math.max(num_(d.chuoiMax) || 0, num_(c.max) || 0);
  d.cap = xpLevel_(num_(s.xp) || 0);
  var lich = c.lich || {}, thang = today.slice(0, 7);
  d.thang = Math.max(num_(x.thM === thang ? d.thang : 0) || 0, Object.keys(lich).filter(function (k) { return lich[k] === 'h' && k.slice(0, 7) === thang; }).length);
  x.thM = thang;
  d.cuoiL = hhCuoiTuan_(lich, today);
  if (c.mat) x.tat = 1;
  if (x.tat && num_(c.so) >= 7) mo('phoenix');
  var gid = str_(o.row && o.row.nhom);
  if (gid) {
    mo('nh1');
    try {
      var g = readTable_('Nhom').filter(function (r) { return str_(r.id) === gid; })[0];
      if (g) { // soát G-3: chỉ tính lửa nhóm từ khi em ở nhóm này (không nhận kỷ lục cũ của nhóm)
        var gc = num_(g.chuoi) || 0;
        if (x.nhG !== gid) { x.nhG = gid; x.nhGoc = gc; } // vừa vào nhóm (hoặc lần đầu thấy): mốc là lửa hiện tại
        else if (gc < (num_(x.nhGoc) || 0)) x.nhGoc = 0; // lửa nhóm đã tắt rồi cháy lại
        d.nhLua = Math.max(num_(d.nhLua) || 0, gc - (num_(x.nhGoc) || 0));
      }
    } catch (eN) { /* bỏ qua */ }
  }
  var nhan = s.tn && Array.isArray(s.tn.nhan) ? s.tn.nhan : [];
  if (nhan.length) {
    var nw = Array.isArray(x.nw) ? x.nw : [];
    nhan.forEach(function (w) { if (nw.indexOf(w) < 0) nw.push(w); });
    x.nw = nw.slice(-60);
    d.nhmt = Math.max(num_(d.nhmt) || 0, x.nw.length);
  }
  if (s.tt) { // Pha 19
    if (s.tt.tem.length) d.ttTem = Math.max(num_(d.ttTem) || 0, s.tt.tem.length);
    if (s.tt.nhan.length) d.ttLop = Math.max(num_(d.ttLop) || 0, s.tt.nhan.length);
  }
  if (o.soTay) hhSoTayRows_(h, o.soTay);
  if (o.nb) hhSoTayNb_(h, o.nb, mo);
}

/** Số tuần liền (tới tuần gần nhất đã qua thứ Bảy) học cả thứ Bảy và Chủ nhật. */
function hhCuoiTuan_(lich, today) {
  var n = 0;
  var w = xpWeek_(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10), 5));
  for (var i = 0; i < 6; i++) {
    var t7 = nvAddDays_(w, 5), cn = nvAddDays_(w, 6);
    var du = lich[t7] === 'h' && lich[cn] === 'h';
    if (du) n++;
    else if (i === 0 && cn >= today) { /* tuần này chưa hết: không làm đứt */ }
    else break;
    w = nvAddDays_(w, -7);
  }
  return n;
}

function hhSoTayRows_(h, rows) {
  var pl = 0, gc = 0;
  Object.keys(rows || {}).forEach(function (k) {
    if (k === NB_CHUNG) return;
    var r = rows[k], m = str_(r.loai);
    if (!NB_LOAI[m] || m === 'CHUA_RO' || str_(r.nguon) !== 'HS') return;
    pl++;
    if (xpGhiChuDu_(r.ghiChu)) gc++;
  });
  h.dem.pl = Math.max(num_(h.dem.pl) || 0, pl);
  h.dem.gc = Math.max(num_(h.dem.gc) || 0, gc);
}

function hhSoTayNb_(h, nb, mo) {
  var items = (nb && nb.items) || [], d = h.dem;
  var xanh = items.filter(function (x) { return x.mau === 'xanh'; });
  d.kp = Math.max(num_(d.kp) || 0, xanh.length);
  // kiểm thử N-KT2: loại lỗi tính theo lúc câu lên xanh lần đầu máy thấy (đổi loại sau đó không đếm thêm)
  var LOAI5 = ['CONG_THUC', 'DOC_DE', 'TINH_TOAN', 'SOT', 'HONG_KT'];
  var kl = h.x.kpL && typeof h.x.kpL === 'object' && !Array.isArray(h.x.kpL) ? h.x.kpL : {};
  xanh.forEach(function (x) {
    var key = str_(x.key);
    if (key && !(key in kl) && Object.keys(kl).length < 400) kl[key] = x.loi && LOAI5.indexOf(x.loi.ma) >= 0 ? x.loi.ma : '';
  });
  h.x.kpL = kl;
  LOAI5.forEach(function (m) {
    var k = 'kp_' + m;
    d[k] = Math.max(num_(d[k]) || 0, Object.keys(kl).filter(function (key) { return kl[key] === m; }).length);
  });
  var byCh = {};
  items.forEach(function (x) {
    if (!x.loi || NB_SAI_NGOO.indexOf(x.loi.ma) < 0) return;
    (byCh[x.chuong] = byCh[x.chuong] || []).push(x);
  });
  Object.keys(byCh).forEach(function (k) {
    var its = byCh[k];
    if (its.length >= 5 && its.every(function (x) { return x.mau === 'xanh'; })) mo('sach');
  });
}

/** Mở huy hiệu theo bộ đếm và hạng chương. */
function hhKiem_(h, mo, dm) {
  dm.ds.forEach(function (x) { if (x.dk && x.n && (num_(h.dem[x.dk]) || 0) >= x.n) mo(x.id); });
  Object.keys(h.ch).forEach(function (k) {
    var c = h.ch[k], tl = hhTiLeCh_(c, true);
    if ((num_(c.d) || 0) >= HH_CH.DONG) mo('CH:' + k + ':dong');
    if ((num_(c.n) || 0) >= HH_CH.BAC_CAU && tl >= HH_CH.BAC_TL) mo('CH:' + k + ':bac');
    if ((num_(c.n) || 0) >= HH_CH.VANG_CAU && tl >= HH_CH.VANG_TL && (num_(c.vd) || 0) >= HH_CH.VANG_VD) mo('CH:' + k + ':vang');
  });
}
/** Tỉ lệ điểm (%) của các câu gần nhất của một chương. */
function hhTiLeCh_(c, tho) {
  var g = Array.isArray(c && c.g) ? c.g : [];
  if (!g.length) return 0;
  var tb = g.reduce(function (a, b) { return a + num_(b); }, 0) / g.length;
  return tho ? tb : Math.floor(tb); // kiểm thử G-KT1: 69,5% không thành 70% (so ngưỡng bằng số chưa làm tròn)
}
/** Đếm huy hiệu ẩn đã mở → Thợ săn kho báu. */
function hhAn_(h, mo, dm) {
  h.dem.an = dm.ds.filter(function (x) { return x.bo === 'an' && x.bat && x.id !== 'sankho' && h.co[x.id]; }).length; // G-KT5: bỏ huy hiệu thầy tắt
  if (h.dem.an >= 10) mo('sankho');
}

/** Q2: dựng lại bộ đếm từ bài cũ của em (đề thi + luyện tập), tối đa 300 bài gần nhất. */
function hhTinhLai_(st, h, boQua, mo, now) {
  var giu = {};
  HH_DEM_GIU.forEach(function (k) { if (h.dem[k] != null) giu[k] = h.dem[k]; });
  h.dem = giu; h.ch = {};
  h.x = { nw: h.x.nw, tat: h.x.tat };
  hhBaiCu_(st, boQua).forEach(function (b) { hhBai_(h, b, mo); });
}

/** Các bài cũ của em, cũ → mới, dạng hhBai_. */
function hhBaiCu_(st, boQua) {
  var exams = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; });
  var all = [];
  rowsWhere_('KetQua', 'studentId', st.id).forEach(function (r, i) { if (str_(r.id) !== str_(boQua)) all.push({ r: r, thi: true, t: timeOf_(r.nopLuc), i: i }); });
  rowsWhere_('KetQuaLuyenTap', 'studentId', st.id).forEach(function (r, i) { if (str_(r.id) !== str_(boQua)) all.push({ r: r, thi: false, t: timeOf_(r.nopLuc), i: 100000 + i }); });
  all.sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); });
  var luot = {}, dau = {}, prevThi = [];
  all.forEach(function (x) {
    if (!x.thi) return;
    var eid = str_(x.r.examId);
    luot[eid] = (luot[eid] || 0) + 1;
    x.luot = luot[eid];
    x.lanDau = dau[eid];
    if (dau[eid] == null) dau[eid] = num_(x.r.diem);
    x.san = xpGoalFloor_(prevThi);
    prevThi.push(x.r);
  });
  var dauTT = nrLuotDau_(all.filter(function (x) { return !x.thi; }).map(function (x) { return x.r; })); // Pha 18: lượt đầu mỗi đề thi thử
  var qsOf = {}, pool = null;
  var cauThi = function (eid, stt) {
    if (!qsOf[eid]) { try { qsOf[eid] = examQuestions_(eid); } catch (e) { qsOf[eid] = []; } }
    return qsOf[eid].filter(function (q) { return q.stt === stt; })[0] || null;
  };
  var cauKho = function (k) {
    if (!k) return null;
    if (pool === null) { try { pool = poolIndex_().byMa; } catch (e) { pool = {}; } }
    return pool[k] || null;
  };
  return all.slice(-HH_TINH_LAI_MAX).map(function (x) {
    var r = x.r;
    var items = parseJson_(r.chiTiet, []);
    if (!Array.isArray(items)) items = [];
    items = items.filter(function (dd) { return dd && !dd.gone; }).map(function (dd) {
      var q = null;
      if (x.thi) q = cauThi(str_(r.examId), num_(dd.s));
      else if (dd.q && String(dd.q).lastIndexOf('#') > 0) { var qq = String(dd.q); q = cauThi(qq.slice(0, qq.lastIndexOf('#')), num_(qq.slice(qq.lastIndexOf('#') + 1))); }
      if (!q || (dd.k && q.maKho && q.maKho !== dd.k)) q = cauKho(dd.k) || q;
      var a = dd.a == null ? '' : String(dd.a);
      return hhCau_({ loai: dd.l, mucDo: dd.md, correct: !!num_(dd.c), answered: dd.l === 'DS' ? /[DS]/.test(a) : a.trim() !== '',
        score: dd.sc, max: dd.m, answer: a, chuDe: dd.cd }, q);
    });
    var e = x.thi ? exams[str_(r.examId)] : null;
    var dur = e ? Math.round(num_(e.thoiGian) * 60) : 0, used = num_(r.thoiGianGiay);
    var done = items.filter(function (i) { return i.ans; }).length;
    var serious = items.length > 0 && done * 2 >= items.length && !(dur > 0 && used * 3 < dur);
    return {
      kind: x.thi ? 'thi' : 'luyen', kieu: str_(r.kieu), items: items, serious: serious, hetLuot: x.thi && x.luot > XP_LUOT_DE,
      diem: num_(r.diem), goal: str_(r.mucTieu) === '' ? null : num_(r.mucTieu), san: x.san, dur: dur, used: used,
      roi: str_(r.roiTrang) === '' ? '' : num_(r.roiTrang), lanDau: x.lanDau, t: x.t || Date.now(),
      lapTT: !x.thi && str_(r.kieu) === 'THI_THU' && dauTT[str_(r.examId)] !== r
    };
  });
}

/** Các chương có trong hệ thống (cột Chương của CauHoi + kho luyện tập). */
function hhChuongDs_() {
  if (MEMO_.__hhCh) return MEMO_.__hhCh;
  var m = {};
  var them = function (ten, lop) { if (ten && !m[ten]) m[ten] = { ten: ten, lop: lop || '' }; else if (ten && lop && !m[ten].lop) m[ten].lop = lop; };
  try { readTable_('CauHoi').forEach(function (q) { them(hhTenChuong_(q.chuong), hhLop_('', q.maKho)); }); } catch (e) { /* bỏ qua */ }
  try { poolIndex_().rows.forEach(function (x) { if (x.bat) them(hhTenChuong_(x.chuong), hhLop_(x.lop, x.maKho)); }); } catch (e) { /* bỏ qua */ }
  return (MEMO_.__hhCh = m);
}

/** Tỉ lệ (%) bạn cùng lớp đã có từng huy hiệu (Q8): chỉ phần trăm, đệm 10 phút; lớp dưới 10 em thì không có. */
var HH_TL_LOP_MIN = 10;
function hhTiLeLop_(lop) {
  var cache = scriptCache_(), key = 'hhtl_' + String(lop).replace(/[^\w]/g, '_');
  if (cache) { var hit = parseJson_(cache.get(key), null); if (hit && typeof hit === 'object') return hit; }
  var ids = {}, n = 0;
  activeStudents_().forEach(function (s) { if (str_(s.lop) === str_(lop)) { ids[s.id] = 1; n++; } });
  var dem = {};
  readTable_('ThanhTich').forEach(function (r) {
    if (!ids[str_(r.studentId)] || !str_(r.huyHieu)) return;
    Object.keys(hhParse_(r.huyHieu).co).forEach(function (k) { dem[k] = (dem[k] || 0) + 1; });
  });
  var out = {};
  if (n >= HH_TL_LOP_MIN) Object.keys(dem).forEach(function (k) { out[k] = Math.round(dem[k] * 100 / n); }); // soát G-7: lớp ít em thì không hiện %
  if (cache) { try { cache.put(key, JSON.stringify(out), 600); } catch (e) { /* bỏ qua */ } }
  return out;
}

/** Bộ sưu tập để hiện (học sinh hoặc giáo viên xem). o: { tiLe, moi, gv } */
function hhView_(h, o) {
  o = o || {};
  var dm = hhDanhMuc_(), tiLe = o.tiLe || {}, moi = {};
  (o.moi || h.moi).forEach(function (id) { moi[id] = 1; });
  var soAn = 0;
  var ds = dm.ds.filter(function (x) { return x.bat; }).map(function (x) {
    var co = h.co[x.id] || '', an = x.hang === 'an' && !co && !o.gv;
    var v = { id: an ? 'an' + (++soAn) : x.id, bo: x.bo, icon: an ? '?' : x.icon, ten: an ? '' : x.ten, moTa: an ? '' : x.moTa, hang: x.hang, ngay: co, moi: !!moi[x.id] };
    if (an) v.goiY = x.goiY;
    if (!co && x.dk && x.n > 1 && !an) v.tienDo = [Math.min(num_(h.dem[x.dk]) || 0, x.n), x.n];
    if (!an && tiLe[x.id] != null) v.tiLe = tiLe[x.id];
    return v;
  });
  var sys = hhChuongDs_(), chTen = {};
  Object.keys(sys).forEach(function (k) { chTen[k] = sys[k].lop; });
  Object.keys(h.ch).forEach(function (k) { if (!(k in chTen)) chTen[k] = str_(h.ch[k].l); });
  Object.keys(h.co).forEach(function (id) { var m = id.match(/^CH:(.+):(dong|bac|vang)$/); if (m && !(m[1] in chTen)) chTen[m[1]] = ''; });
  var hangBat = HH_CH_HANG.filter(function (g) { return dm.ch[g[0]].bat; }).map(function (g) { return g[0]; });
  var ch = Object.keys(chTen).filter(function (k) { return h.ch[k] || hangBat.some(function (g) { return h.co['CH:' + k + ':' + g]; }); }).map(function (k) {
    var c = h.ch[k] || {}, hang = {}, info = {};
    hangBat.forEach(function (g) {
      var id = 'CH:' + k + ':' + g;
      hang[g] = h.co[id] || '';
      if (moi[id]) info[g] = 1;
      if (tiLe[id] != null) info[g + 'TiLe'] = tiLe[id];
    });
    return { ten: k, lop: chTen[k] || str_(c.l), icon: hhIconChuong_(k), d: num_(c.d) || 0, n: num_(c.n) || 0, tl: hhTiLeCh_(c), vd: num_(c.vd) || 0, hang: hang, moi: info };
  }).sort(function (a, b) { return (b.lop || '0').localeCompare(a.lop || '0') || sortVi_(a.ten, b.ten); });
  var soCh = Object.keys(chTen).length;
  var tong = ds.filter(function (x) { return x.ngay; }).length + ch.reduce(function (t, c) { return t + hangBat.filter(function (g) { return c.hang[g]; }).length; }, 0);
  var bo = HH_BO.map(function (b) {
    if (b[0] === 'chuong') return { ma: b[0], icon: b[1], ten: b[2], n: soCh * hangBat.length, co: tong - ds.filter(function (x) { return x.ngay; }).length };
    var its = ds.filter(function (x) { return x.bo === b[0]; });
    return { ma: b[0], icon: b[1], ten: b[2], n: its.length, co: its.filter(function (x) { return x.ngay; }).length };
  });
  return {
    bat: true, tong: tong, toiDa: ds.length + soCh * hangBat.length, bo: bo, ds: ds, ch: ch,
    chHang: HH_CH_HANG.filter(function (g) { return dm.ch[g[0]].bat; }).map(function (g) { var c = dm.ch[g[0]]; return { hang: g[0], icon: c.icon, ten: c.tenHang, mau: c.mau, moTa: c.moTa }; }),
    chNguong: HH_CH,
    moi: Object.keys(moi).filter(function (id) { return h.co[id]; }),
    trung: hhTrung_(h)
  };
}
/** Huy hiệu em chọn trưng (đã có, đang bật) — dạng gọn. */
function hhTrung_(h) {
  return (h.trung || []).filter(function (id) { return h.co[id]; }).map(function (id) { return hhInfo_(id); }).filter(Boolean).slice(0, HH_TRUNG_MAX)
    .map(function (x) { return { id: x.id, icon: x.icon, ten: x.ten, hang: x.hang }; });
}

/** "Báo lỗi một câu và thầy đánh dấu câu đó Cần sửa" (đọc bảng đã đệm). */
function hhThamTu_(st) {
  try {
    var bao = {};
    readTable_('BaoLoiCau').forEach(function (r) { if (str_(r.studentId) === st.id) { if (str_(r.maKho)) bao[str_(r.maKho)] = 1; if (str_(r.khoa)) bao[str_(r.khoa)] = 1; } });
    if (!Object.keys(bao).length) return false;
    return readTable_('SoatCau').some(function (r) { return str_(r.trangThai) === 'CAN_SUA' && bao[str_(r.ma)]; });
  } catch (e) { return false; }
}

/* ---------- lệnh học sinh ---------- */
function apiHuyHieuCuaEm_(req) {
  var st = requireStudent_(req);
  if (!hhOn_()) return { bat: false };
  var now = Date.now();
  var nb = null;
  try { nb = notebookOn_() ? nbCompute_(st) : null; } catch (e) { nb = null; }
  var tham = hhThamTu_(st);
  var tiLe = {};
  try { tiLe = hhTiLeLop_(str_(st.lop)); } catch (e) { tiLe = {}; }
  var r = withLock_(function () {
    var row = xpRowOf_(st.id, true), s = xpState_(row, now);
    delete MEMO_['__rw_SoTay\u0001studentId\u0001' + st.id];
    var rows = null;
    try { rows = nbRows_(st); } catch (e) { rows = null; }
    hhXet_(st, s, { now: now, row: row, nb: nb, soTay: rows, thamtu: tham });
    var h = s.hh, ra = { h: JSON.parse(JSON.stringify(h)), coSan: null };
    if (h.tlDs.length && !h.tlXem) { // màn 8: một lần, nhớ theo máy chủ
      ra.coSan = h.tlDs.slice();
      h.tlXem = dayOf_(now);
    }
    if (h.moi.length) h.moi = [];
    if (JSON.stringify(h) !== (row ? str_(row.huyHieu) : '')) hhGhi_(st.id, row, h);
    return ra;
  });
  // soát G-5: dựng phần xem (đọc danh mục chương) ngoài khóa
  var v = hhView_(r.h, { tiLe: tiLe });
  if (r.coSan) v.coSan = r.coSan.map(function (id) { return hhInfo_(id); }).filter(Boolean).map(function (x) { return { id: x.id, icon: x.icon, ten: x.ten, hang: x.hang }; });
  return v;
}

function apiHuyHieuTrung_(req) {
  var st = requireStudent_(req);
  if (!hhOn_()) throw new Error(HH_OFF);
  var ids = (Array.isArray(req.ids) ? req.ids : []).map(str_).filter(String);
  ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; });
  if (ids.length > HH_TRUNG_MAX) throw new Error('Em chỉ trưng được tối đa ' + HH_TRUNG_MAX + ' huy hiệu. Bỏ bớt một huy hiệu nhé.');
  var now = Date.now();
  return withLock_(function () {
    var row = xpRowOf_(st.id, true), s = xpState_(row, now), h = s.hh;
    ids.forEach(function (id) { if (!h.co[id] || !hhInfo_(id)) throw new Error('Em chưa có huy hiệu này.'); });
    h.trung = ids;
    hhGhi_(st.id, row, h);
    return { trung: hhTrung_(h) };
  });
}

/** Trang chủ: số huy hiệu mới (chấm đỏ trên mục Thành tích). Chưa tính lại lần nào cũng báo 1 (mục mới mở). */
function hhMoiDem_(s) {
  var h = s.hh || hhParse_(null);
  return h.moi.filter(function (id) { return h.co[id] && hhInfo_(id); }).length + (!h.tl || (h.tlDs.length && !h.tlXem) ? 1 : 0);
}

/** Sổ tay (phân loại, ghi chú): chỉ ghi khi mở huy hiệu mới. Lỗi bỏ qua. */
function hhSoTayNhe_(st) {
  try {
    var now = Date.now();
    withLock_(function () {
      var row = xpRowOf_(st.id, true), s = xpState_(row, now);
      delete MEMO_['__rw_SoTay\u0001studentId\u0001' + st.id];
      var r = hhXet_(st, s, { now: now, row: row, soTay: nbRows_(st), tinhLai: false });
      if (r.moi.length) hhGhi_(st.id, row, s.hh);
    }, 5000);
  } catch (e) { try { console.error('hhSoTayNhe_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ } }
}

/** Trong khóa của lệnh nhóm: cộng bộ đếm / mở một huy hiệu cho em, ghi qua nhomGhiTT_. Lỗi bỏ qua. */
function hhNhom_(ctx, sid, fn) {
  try {
    var r = ctx.row[sid];
    var h = hhParse_(r && r.huyHieu), day = dayOf_(Date.now()), moi = [];
    var mo = function (id) { if (!h.co[id] && hhInfo_(id)) { h.co[id] = day; moi.push(id); } };
    var truoc = JSON.stringify(h);
    fn(h, mo);
    var dm = hhDanhMuc_();
    hhKiem_(h, mo, dm);
    hhAn_(h, mo, dm);
    if (moi.length) h.moi = h.moi.concat(moi).slice(-HH_MOI_MAX);
    if (JSON.stringify(h) !== truoc) nhomGhiTT_(ctx, sid, { huyHieu: JSON.stringify(h) });
  } catch (e) { try { console.error('hhNhom_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ } }
}

/* ---------- giáo viên ---------- */
function hhTomEm_(h, today) {
  var tu = nvAddDays_(today, -6), tl = {};
  h.tlDs.forEach(function (id) { tl[id] = 1; });
  var ids = Object.keys(h.co).filter(function (id) { return hhInfo_(id); });
  return { tong: ids.length, tuan: ids.filter(function (id) { return h.co[id] >= tu && !tl[id]; }).length };
}

function apiAdminHuyHieuLop_(req) {
  requireTeacher_(req);
  var lop = str_(req.lop), today = dayOf_(Date.now()), tu = nvAddDays_(today, -6);
  var hs = {};
  activeStudents_().forEach(function (s) { if (!lop || str_(s.lop) === lop) hs[s.id] = s; });
  var moi = [], em = [];
  readTable_('ThanhTich').forEach(function (r) {
    var s = hs[str_(r.studentId)];
    if (!s) return;
    var h = hhParse_(r.huyHieu), tl = {};
    h.tlDs.forEach(function (id) { tl[id] = 1; });
    em.push(Object.assign({ id: s.id, hoTen: s.hoTen, lop: s.lop }, hhTomEm_(h, today)));
    Object.keys(h.co).forEach(function (id) {
      if (h.co[id] < tu || tl[id]) return;
      var x = hhInfo_(id);
      if (x) moi.push({ studentId: s.id, hoTen: s.hoTen, id: id, icon: x.icon, ten: x.ten, hang: x.hang, ngay: h.co[id] });
    });
  });
  moi.sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : String(a.hoTen).localeCompare(String(b.hoTen), 'vi'); });
  return { lop: lop, bat: hhOn_(), thanhTich: thanhTichOn_(), em: em, moiTuan: moi.slice(0, 20), soDong: (function () { try { return readTable_('HuyHieu').length; } catch (e) { return 0; } })() };
}

function apiAdminHuyHieuEm_(req) {
  requireTeacher_(req);
  var sid = str_(req.studentId);
  var s = findStudent_(sid);
  if (!s) throw new Error('Không tìm thấy học sinh.');
  var row = xpRowOf_(sid);
  var v = hhView_(hhParse_(row && row.huyHieu), { gv: true, moi: [] });
  v.hoTen = s.hoTen; v.lop = s.lop; v.studentId = sid;
  return v;
}

/** setup(): điền các dòng còn thiếu của trang HuyHieu (87 huy hiệu cố định + 3 dòng mẫu cho Chương); dòng thầy đã sửa giữ nguyên. */
function seedHuyHieu_() {
  var co = {};
  readTable_('HuyHieu').forEach(function (r) { co[str_(r.ma)] = 1; });
  var add = HH_DS.filter(function (d) { return !co[d[0]]; }).map(function (d) { return { ma: d[0], bieuTuong: d[2], ten: d[3], moTa: d[4], bat: 'CO' }; })
    .concat(HH_CH_HANG.filter(function (g) { return !co['CH_' + g[0]]; }).map(function (g) { return { ma: 'CH_' + g[0], bieuTuong: g[1], ten: g[3], moTa: g[4], bat: 'CO' }; }));
  if (add.length) appendRows_('HuyHieu', add);
}

/* =====================================================================
 *  PHA 15 — LOẠI ĐỀ, BIỆT DANH, XẾP HẠNG XP TUẦN
 *  Loại đề (cột "Loại đề" của DeThi): KIEM_TRA (ô trống) — bảng tên thật, 10 bạn đầu + em, hiện sau giờ đóng đề;
 *  THI_DUA / LUYEN_TAP — bảng biệt danh (không lớp, không tên, không mã), 10 bạn đầu + em.
 *  Biệt danh ở 3 cột cuối HocSinh; ô trống = biệt danh ghép cố định theo mã HS.
 * ===================================================================== */

var LOAI_DE = { KIEMTRA: 'KIEM_TRA', THIDUA: 'THI_DUA', LUYENTAP: 'LUYEN_TAP' };
var XH_TOP = 10;
/** Loại của một đề (hoặc giá trị gửi lên): giá trị lạ / ô trống = Kiểm tra. */
function loaiDe_(e) { return LOAI_DE[plain_(e && e.loaiDe)] || 'KIEM_TRA'; }
function xhXpOn_() { return thanhTichOn_() && yes_(getSetting_('HIEN_BANG_XEP_HANG')) && yes_(getSetting_('CHO_XH_XP_TUAN')); }

// ---------- biệt danh ----------
var BD_DANH = ['Neutrino', 'Photon', 'Electron', 'Proton', 'Quark', 'Hạt Higgs', 'Con Lắc', 'Lò Xo', 'Sóng Dừng', 'Tia Gamma',
  'Tia Laze', 'Thấu Kính', 'Lăng Kính', 'Nam Châm', 'Tụ Điện', 'Cuộn Cảm', 'Điện Trở', 'Ampe Kế', 'Vôn Kế', 'Ròng Rọc',
  'Đòn Bẩy', 'Mặt Phẳng Nghiêng', 'Vệ Tinh', 'Sao Chổi', 'Thiên Hà', 'Lỗ Đen', 'Tên Lửa', 'Phi Thuyền', 'Nguyên Tử', 'Phân Tử',
  'Hạt Nhân', 'Đồng Vị', 'Từ Trường', 'Điện Trường', 'Quang Phổ', 'Cầu Vồng', 'Tia Chớp', 'Khí Cầu', 'Pít Tông', 'Nhiệt Kế'];
var BD_TINH = ['Tốc Hành', 'Lặng Lẽ', 'Kiên Trì', 'Hiền Hòa', 'Chăm Chỉ', 'Bền Bỉ', 'Tinh Nghịch', 'Nhanh Nhẹn', 'Rực Rỡ', 'Vui Vẻ',
  'Bình Tĩnh', 'Dũng Cảm', 'Tò Mò', 'Thông Thái', 'Siêu Tốc', 'Lấp Lánh', 'Mạnh Mẽ', 'Ung Dung', 'Chính Xác', 'Tỉnh Táo',
  'Tự Tin', 'Ổn Định', 'Bứt Phá', 'Năng Động', 'Sáng Tạo', 'Cần Mẫn', 'Điềm Tĩnh', 'Nhiệt Huyết', 'Kiên Định', 'Lạc Quan'];
// Từ cấm có sẵn. Từ ngắn so theo cả chữ (gõ không dấu cũng bắt: "lon" cấm nhưng "lớn" thì không); cụm dài so theo chuỗi liền.
var BD_TU_CAM = ['địt', 'đụ', 'đéo', 'lồn', 'buồi', 'cặc', 'cứt', 'đĩ', 'điếm', 'dm', 'dmm', 'dcm', 'đcm', 'cđm', 'vcl', 'vkl', 'vl', 'cl', 'clm', 'clgt', 'cc',
  'đm', 'đờ mờ', 'cờ hó', 'chó', 'vãi', 'loz', 'lz', 'đjt', 'djt', 'đmm', 'cmm', 'cmn', 'dkm', 'đkm', 'vailon', 'vailoz', 'ngu', 'óc chó', 'chó chết', 'mẹ mày', 'bố mày', 'con đĩ',
  'đồ ngu', 'thằng ngu', 'sex', 'fuck', 'fuk', 'shit', 'bitch', 'porn', 'dick', 'pussy', 'nigga', 'nigger', 'ditme', 'dit me', 'du ma', 'đụ má', 'đéo mẹ', 'vãi lồn'];
/** Từ cấm còn chặn khi đổi dấu thanh (Lôn, đit) — chỉ những từ mà bản bỏ dấu thanh không phải từ thường. */
var BD_TU_THANH = ['lồn', 'địt', 'cặc', 'buồi'];
/** Từ cấm còn chặn khi dính liền chữ khác (Lồnto, Fuckboy). Bản không dấu chỉ xét từ ≥ 4 chữ để khỏi chặn nhầm "Long", "Nguyên". */
var BD_TU_DINH = ['lồn', 'địt', 'cặc', 'buồi', 'loz', 'vcl', 'vkl', 'dcm', 'đcm', 'clgt', 'dkm', 'đkm', 'fuck', 'shit', 'bitch', 'porn', 'dick', 'pussy', 'nigga', 'nigger', 'sex'];
var BD_TU_OK = ['cacbon', 'cacbonic', 'cacao', 'essex', 'sussex', 'dickens'];
// Từ chỉ cấm khi gõ đúng dấu: bản không dấu là từ lành hay gặp ("Vai Trò", "Cho")
var BD_TU_CO_DAU = ['chó', 'vãi'];
/** Chữ được dùng trong biệt danh: chữ Việt, chữ Latin không dấu, số, dấu cách (không nhận chữ Nga, chữ toàn khổ, ký tự trống…). */
var BD_CHU = /^[0-9 a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+$/;

function bdStrip_(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
/** Bỏ dấu thanh (huyền, sắc, hỏi, ngã, nặng), giữ ă â ê ô ơ ư đ. */
function bdThanh_(t) { return String(t).normalize('NFD').replace(/[̣̀́̃̉]/g, '').normalize('NFC'); }
/** Chữ thường NFC, tách theo từ. */
function bdTu_(t) { return String(t == null ? '' : t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).filter(String); }
function bdGopLap_(w) { return w.replace(/(.)\1+/gu, '$1'); } // fuuuck → fuck
/** Khóa so trùng: không dấu, không cách, chữ thường. */
function bdKhoa_(t) { return bdStrip_(String(t == null ? '' : t)).replace(/[^a-z0-9]/g, ''); }
/** Gộp các chữ cái rời liền nhau thành một từ (d m → dm). */
function bdDinh_(tu) {
  var out = [], run = '';
  tu.concat(['..']).forEach(function (w) {
    if (w.length === 1) { run += w; return; }
    if (run.length > 1) out.push(run);
    run = '';
  });
  return out;
}
var BD_ASCII = /^[a-z0-9]+$/;
function bdCam_(ten) {
  var tu0 = bdTu_(ten);
  if (!tu0.length) return false;
  var cand = [], add = function (w) { if (w && cand.indexOf(w) < 0) cand.push(w); };
  tu0.forEach(function (w) {
    add(w); add(bdGopLap_(w));
    if (/\d/.test(w) && /\p{L}/u.test(w)) { // số thay chữ: L0n, Đ1t, sh1t
      [w.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't'), w.replace(/0/g, 'o').replace(/1/g, 'l')]
        .forEach(function (x) { add(x); add(bdGopLap_(x)); });
    }
  });
  var cap = []; // hai từ liền nhau ghép lại (l ồn, ng u): chỉ so trọn từ
  tu0.forEach(function (w, i) { if (i + 1 < tu0.length) { cap.push(w + tu0[i + 1]); cap.push(bdGopLap_(w + tu0[i + 1])); } });
  bdDinh_(tu0).forEach(function (w) { cap.push(w); cap.push(bdGopLap_(w)); });
  var lien = tu0.join(''), lienDs = [lien, bdGopLap_(lien), tu0.map(bdGopLap_).join('')];
  var het = tu0.every(function (w) { return BD_ASCII.test(w); }); // gõ không dấu cả câu
  var them = String(getSetting_('BIET_DANH_TU_CAM') || '').split(/[,;]+/).map(function (x) { return x.trim(); }).filter(String);
  return BD_TU_CAM.concat(them).some(function (c) {
    var ct = bdTu_(c);
    if (!ct.length) return false;
    if (ct.length === 1) {
      var a = ct[0], s = BD_TU_CO_DAU.indexOf(a) >= 0 ? null : bdStrip_(a), th = BD_TU_THANH.indexOf(a) >= 0 ? bdThanh_(a) : null;
      var bang = function (p, w) { return p === a || (BD_ASCII.test(w) && p === s) || (!!th && bdThanh_(p) === th); };
      if (cand.some(function (w) { return bang(w, w); }) || cap.some(function (w) { return bang(w, w); })) return true;
      if (BD_TU_DINH.indexOf(a) < 0 && them.indexOf(c) < 0) return false;
      return cand.some(function (w) {
        if (w.length <= a.length || BD_TU_OK.indexOf(bdStrip_(w)) >= 0) return false;
        var dau = w.slice(0, a.length), cuoi = w.slice(-a.length);
        var khop = function (p) { return p === a || (!!th && bdThanh_(p) === th) || (!!s && s.length >= 4 && BD_ASCII.test(w) && p === s); };
        return khop(dau) || khop(cuoi);
      });
    }
    var cj = ct.join('');
    if (lienDs.some(function (x) { return x.indexOf(cj) >= 0; })) return true;
    return het && lienDs.some(function (x) { return x.indexOf(bdStrip_(cj)) >= 0; }); // chỉ so không dấu khi em gõ không dấu (khỏi chặn nhầm "Đồ Ngủ")
  });
}
function bdHash_(s) {
  var h = 2166136261; s = String(s);
  for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}
/** Ứng viên thứ k của một em: thứ tự riêng theo mã HS trộn khóa bí mật (không đoán ngược được từ mã HS). */
function bdUngVien_(id, k) {
  var n = BD_DANH.length * BD_TINH.length;
  var i = (bdHash_(secret_().slice(0, 16) + ':bd:' + id) + k * 7919) % n; // 7919 nguyên tố cùng nhau với n → đi hết mọi cặp
  return BD_DANH[i % BD_DANH.length] + ' ' + BD_TINH[Math.floor(i / BD_DANH.length)];
}
var BD_AUTO_ = null;
/** Biệt danh máy gán của mọi em: theo thứ tự mã HS, mỗi em lấy ứng viên đầu tiên chưa ai dùng (không trùng nhau, không trùng biệt danh tự đặt). */
function bdAutoMap_() {
  readTable_('HocSinh');
  var src = MEMO_.HocSinh;
  if (BD_AUTO_ && BD_AUTO_.src === src && BD_AUTO_.cam === getSetting_('BIET_DANH_TU_CAM')) return BD_AUTO_.map;
  var map = {}, dung = {};
  (src || []).forEach(function (x) { if (str_(x.bietDanh)) dung[bdKhoa_(x.bietDanh)] = 1; });
  // em đã tự đặt thì không giữ chỗ biệt danh máy gán: em chọn/giữ biệt danh không làm biệt danh máy gán của bạn khác đổi theo
  (src || []).filter(function (x) { return !str_(x.bietDanh); }).map(function (x) { return str_(x.id); }).filter(String).sort().forEach(function (id) {
    for (var k = 0; k < 200; k++) {
      var t = bdUngVien_(id, k), kk = bdKhoa_(t);
      if (t.length > 20 || dung[kk] || bdCam_(t)) continue;
      dung[kk] = 1; map[id] = t; return;
    }
  });
  BD_AUTO_ = { src: src, cam: getSetting_('BIET_DANH_TU_CAM'), map: map };
  return map;
}
/** Biệt danh máy gán cố định theo mã học sinh. */
function bdAuto_(id) {
  var m = bdAutoMap_()[str_(id)];
  if (m) return m;
  for (var k = 0; k < 200; k++) { var t = bdUngVien_(id, k); if (t.length <= 20 && !bdCam_(t)) return t; }
  return BD_DANH[0];
}
function bdTen_(st) { return str_(st && st.bietDanh) || bdAuto_(st && st.id); }
/** Kiểm luật một biệt danh; trả chuỗi lỗi hoặc ''. Không xét lượt đổi. ai: 'em' | 'thay' (cách xưng trong lời báo). */
function bdLoi_(ten, sid, all, ai) {
  var cuoi = ai === 'thay' ? ' Thầy chọn biệt danh khác.' : ' Em chọn biệt danh khác nhé.';
  if (ten.length < 3 || ten.length > 20) return 'Biệt danh dài 3–20 ký tự.';
  if (!BD_CHU.test(ten.toLowerCase())) return 'Biệt danh chỉ gồm chữ tiếng Việt, số và dấu cách.';
  if (/\d{5,}/.test(ten.replace(/ /g, ''))) return 'Biệt danh không ghi dãy số dài (số điện thoại, mã…).' + cuoi;
  if (bdCam_(ten)) return 'Biệt danh có từ không phù hợp.' + cuoi;
  var k = bdKhoa_(ten), kd = ' ' + bdTu_(ten).map(bdKhoa_).join(' ') + ' ';
  var la = function (x) { // tên thật: cả họ tên, tên gọi, hoặc hai chữ cuối ("Văn An")
    var p = String(x.hoTen || '').trim().split(/\s+/).filter(String);
    if (!p.length) return false;
    if (bdKhoa_(x.hoTen) === k || bdKhoa_(p[p.length - 1]) === k) return true;
    return p.length > 2 && kd.indexOf(' ' + p.slice(-2).map(bdKhoa_).join(' ') + ' ') >= 0;
  };
  var trung = all.some(function (x) {
    if (x.id === sid) return la(x); // tên thật của chính em cũng không dùng (bạn khác nhận ra)
    return bdKhoa_(bdTen_(x)) === k || la(x);
  });
  return trung ? 'Đã có bạn dùng biệt danh hoặc tên này, hoặc đây là tên thật.' + cuoi : '';
}
function bdGon_(t) { return String(typeof t === 'string' ? t : '').normalize('NFC').replace(/\s+/g, ' ').trim(); }
/** 3 gợi ý ghép chưa ai dùng. */
function bdGoiY_(all, n) {
  var dung = {};
  all.forEach(function (x) { dung[bdKhoa_(bdTen_(x))] = 1; });
  var out = [], thu = 0;
  while (out.length < (n || 3) && thu++ < 200) {
    var t = BD_DANH[Math.floor(Math.random() * BD_DANH.length)] + ' ' + BD_TINH[Math.floor(Math.random() * BD_TINH.length)];
    var k = bdKhoa_(t);
    if (!dung[k] && t.length <= 20 && !bdCam_(t)) { dung[k] = 1; out.push(t); }
  }
  return out;
}
/** Thứ Hai em được đổi lại ('' = đổi được ngay). Lần chọn đầu và giáo viên sửa không ghi ngày. */
function bdDoiTu_(st, now) {
  var d = chuoiNgay_(st.bietDanhDoi); // Sheets có thể tự đổi ô sang ngày (dd/MM/yyyy)
  if (!d) return '';
  var wkDoi = xpWeek_(new Date(d + 'T12:00:00+07:00').getTime());
  if (wkDoi !== xpWeek_(now)) return '';
  var p = wkDoi.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + 7)).toISOString().slice(0, 10);
}
function apiBietDanhCuaEm_(req) {
  var st = requireStudent_(req);
  var all = readTable_('HocSinh');
  return { ten: bdTen_(st), daChon: !!str_(st.bietDanh), goiY: bdGoiY_(all, 3), doiTu: str_(st.bietDanh) ? bdDoiTu_(st, Date.now()) : '', khoa: yes_(st.bietDanhKhoa) };
}

function apiBietDanhLuu_(req) {
  var me = requireStudent_(req);
  var ten = bdGon_(req.ten);
  return withLock_(function () {
    var now = Date.now();
    var all = readTable_('HocSinh', { fresh: true });
    var st = all.filter(function (x) { return x.id === me.id; })[0];
    if (!st) throw new Error('Không tìm thấy học sinh.');
    if (yes_(st.bietDanhKhoa)) throw new Error('Thầy đã khóa biệt danh của em. Muốn đổi thì em nhắn thầy nhé.');
    var cu = str_(st.bietDanh);
    if (cu && ten === cu) return { ten: ten, daChon: true, doiTu: bdDoiTu_(st, now) }; // không đổi gì
    var lanDau = !str_(st.bietDanh); // chưa chọn, hoặc thầy vừa đưa về biệt danh máy gán: chọn được ngay
    var doiTu = lanDau ? '' : bdDoiTu_(st, now);
    if (doiTu) throw new Error('Em đã đổi biệt danh tuần này. Em đổi được lại từ thứ Hai ' + doiTu.split('-').reverse().join('/') + '.');
    var loi = ten === bdAuto_(st.id) ? '' : bdLoi_(ten, st.id, all, 'em'); // giữ biệt danh máy gán: ghi lại cho chắc (soát S-5)
    if (loi) throw new Error(loi);
    var obj = { bietDanh: ten, bietDanhDoi: lanDau ? '' : dayOf_(now) };
    updateRow_('HocSinh', st._row, obj, 'id', st.id);
    return { ten: ten, daChon: true, doiTu: lanDau ? '' : bdDoiTu_(Object.assign({}, st, obj), now) };
  });
}

/** Giáo viên sửa / khóa biệt danh. ten '' = về biệt danh máy gán. Không tính vào lượt đổi của em. */
function apiAdminBietDanhSua_(req) {
  requireTeacher_(req);
  var ten = bdGon_(req.ten);
  return withLock_(function () {
    var all = readTable_('HocSinh', { fresh: true });
    var st = all.filter(function (x) { return x.id === req.id; })[0];
    if (!st) throw new Error('Không tìm thấy học sinh.');
    var obj = {};
    if ('ten' in req) { // chỉ bấm Khóa thì không đụng biệt danh
      if (ten) { var loi = bdLoi_(ten, st.id, all, 'thay'); if (loi) throw new Error(loi); }
      obj.bietDanh = ten;
    }
    if ('khoa' in req) obj.bietDanhKhoa = yes_(req.khoa) ? 'CO' : ''; // Sheet cũ: lần ghi đầu tự thêm cột (headerOf_)
    updateRow_('HocSinh', st._row, obj, 'id', st.id);
    var moi = Object.assign({}, st, obj);
    return { id: st.id, bietDanh: str_(moi.bietDanh), bietDanhTen: bdTen_(moi), bietDanhKhoa: yes_(moi.bietDanhKhoa) };
  });
}

// ---------- bảng xếp hạng theo đề (học sinh) ----------
/** Xếp hạng chung: bằng nhau cùng hạng. key(r) cho phần so bằng. */
function xhHang_(rows, key) {
  var rank = 0, prev = null;
  rows.forEach(function (r, i) { var k = key(r); if (k !== prev) rank = i + 1; prev = k; r.hang = rank; });
  return rows;
}
/** 10 dòng đầu + dòng của em (nếu ngoài top). */
function xhCat_(rows) {
  var top = rows.slice(0, XH_TOP);
  var me = rows.filter(function (r) { return r.laToi; })[0] || null;
  return { rows: top, me: me, total: rows.length, ngoai: !!(me && top.indexOf(me) < 0) };
}
/** Nhân vật + cấp của các em (một lần đọc ThanhTich), chỉ khi bật Thành tích. */
function xhNv_() {
  if (!thanhTichOn_()) return null;
  var c = scriptCache_(), m = null; // soát S-4: đệm 5 phút, khỏi đọc cả trang ThanhTich mỗi lượt xem bảng
  try { m = JSON.parse((c && c.get('xhnv')) || 'null'); } catch (e) { m = null; }
  if (m) return m;
  m = {};
  readTable_('ThanhTich').forEach(function (r) {
    var id = str_(r.studentId);
    if (!id) return;
    m[id] = { nhanVat: XP_HUONG.indexOf(str_(r.nhanVat)) >= 0 ? str_(r.nhanVat) : '', cap: xpLevel_(Math.max(0, num_(r.xp))) };
    var nt = tdNenParse_(r.nenTen); // Pha 17: nền tên đang chọn, em tự ẩn tên khỏi vinh danh
    if (nt.chon) m[id].nen = nt.chon;
    if (nt.an) m[id].an = 1;
  });
  try { if (c) c.put('xhnv', JSON.stringify(m), 300); } catch (e) { /* quá lớn thì thôi đệm */ }
  return m;
}

function xhHocSinh_(req, st) {
  var exams = readTable_('DeThi').filter(function (e) { return e.trangThai !== 'NHAP' && examVisibleTo_(e, st); });
  var dsDe = exams.map(function (e) { return { id: e.id, tieuDe: e.tieuDe, loaiDe: loaiDe_(e) }; });
  var out = { exams: dsDe, rows: [], me: null, total: 0 };
  if (!req.examId) { out.chonDe = true; return out; } // Pha 15: học sinh không còn bảng "Tổng hợp"
  var e = exams.filter(function (x) { return x.id === req.examId; })[0];
  if (!e) throw new Error('Không tìm thấy đề.');
  var loai = loaiDe_(e);
  out.loaiDe = loai; out.examId = e.id;
  // Kiểm tra có giờ đóng: bảng mở sau giờ đóng + thời gian làm bài + 2 phút (bài làm dở lúc đóng đề nộp nốt),
  // và chỉ tính bài nộp trước lúc bảng mở — xem bảng rồi mới nộp thì không lên bảng (kiểm thử L-V3)
  var moBang = ktMoBang_(e); // Pha 17: tách hàm, thưởng Đỉnh dùng chung mốc
  var best = {};
  readTable_('KetQua').forEach(function (r) {
    if (r.examId !== e.id) return;
    if (moBang && Date.now() >= moBang) { var nl = parseDate_(r.nopLuc); if (nl && nl.getTime() > moBang) return; }
    var cur = best[r.studentId];
    if (loai === 'THI_DUA' && cur) return; // Thi đua: chỉ tính lượt đầu (KetQua ghi theo thứ tự nộp) — làm lại sau khi xem lời giải không leo hạng (khách hàng Pha 15)
    if (!cur || num_(r.diem) > num_(cur.diem) || (num_(r.diem) === num_(cur.diem) && num_(r.thoiGianGiay) < num_(cur.thoiGianGiay))) best[r.studentId] = r;
  });
  var hs = {};
  readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
  var rows = Object.keys(best).map(function (k) {
    var r = best[k];
    return { sid: k, r: r, diem: num_(r.diem), thoiGianGiay: num_(r.thoiGianGiay), thoiGianLam: r.thoiGianLam, laToi: k === st.id };
  }).sort(function (a, b) { return (b.diem - a.diem) || (a.thoiGianGiay - b.thoiGianGiay); });
  xhHang_(rows, function (r) { return r.diem + '|' + r.thoiGianGiay; });
  if (loai === 'KIEM_TRA') {
    if (moBang && Date.now() < moBang) { // Q2: chưa tới giờ đóng đề (+ thời gian làm bài) → chỉ có điểm của em
      var mine = rows.filter(function (r) { return r.laToi; })[0];
      out.choDong = new Date(moBang).toISOString();
      out.me = mine ? { diem: mine.diem, thoiGianLam: mine.thoiGianLam, laToi: true } : null;
      return out;
    }
    var an = yes_(getSetting_('BXH_AN_TEN'));
    rows = rows.map(function (r) {
      return { hang: r.hang, hoTen: an && !r.laToi ? shortName_(r.r.hoTen) : r.r.hoTen, lop: r.r.lop, diem: r.diem, thoiGianLam: r.thoiGianLam, laToi: r.laToi };
    });
  } else {
    var nv = xhNv_();
    rows = rows.map(function (r) {
      var o = { hang: r.hang, bietDanh: bdTen_(hs[r.sid] || { id: r.sid }), diem: r.diem, thoiGianLam: r.thoiGianLam, laToi: r.laToi };
      if (nv && nv[r.sid]) { o.nhanVat = nv[r.sid].nhanVat; o.cap = nv[r.sid].cap; tdGan_(o, r.sid, nv[r.sid].nen || '', true); }
      return o;
    });
  }
  return Object.assign(out, xhCat_(rows));
}

// ---------- xếp hạng XP tuần ----------
function apiXepHangXpTuan_(req) {
  var st = requireStudent_(req);
  if (!xhXpOn_()) throw new Error('Giáo viên đang tắt xếp hạng XP tuần.');
  var truong = req.pham === 'truong';
  var now = Date.now(), wk = xpWeek_(now);
  var ck = 'xhxp_' + wk + '_' + (truong ? '*' : bdHash_('lop:' + st.lop).toString(36)); // soát S-8: "12 Lý" và "12 Lí" khác khóa
  var c = scriptCache_(), d = null;
  try { d = JSON.parse(c.get(ck) || 'null'); } catch (e) { d = null; }
  if (!d) {
    var hs = {};
    readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
    var tuan = [], truoc = [], pw = xpPrevWeek_(wk);
    readTable_('ThanhTich').forEach(function (r) {
      var id = str_(r.studentId), x = hs[id];
      if (!x || x.trangThai === 'KHOA' || (!truong && x.lop !== st.lop)) return;
      var tu = str_(r.tuan);
      var xt = tu === wk ? num_(r.xpTuan) : 0;
      var xp = tu === wk ? num_(r.xpTuanTruoc) : tu === pw ? num_(r.xpTuan) : 0;
      if (xt > 0) tuan.push([id, xt]);
      if (xp > 0) truoc.push([id, xp]);
    });
    var sx = function (a, b) { return (b[1] - a[1]) || String(a[0]).localeCompare(String(b[0])); };
    tuan.sort(sx); truoc.sort(sx);
    d = { tuan: tuan, truoc: truoc.slice(0, 3) };
    try { c.put(ck, JSON.stringify(d), 300); } catch (e) { /* bảng quá lớn thì không đệm */ }
  }
  var hs2 = {};
  readTable_('HocSinh').forEach(function (x) { hs2[x.id] = x; });
  var nv = xhNv_() || {};
  var rows = d.tuan.map(function (p) {
    var o = { bietDanh: bdTen_(hs2[p[0]] || { id: p[0] }), xpTuan: p[1], laToi: p[0] === st.id };
    if (nv[p[0]]) { o.nhanVat = nv[p[0]].nhanVat; o.cap = nv[p[0]].cap; tdGan_(o, p[0], nv[p[0]].nen || '', true); }
    return o;
  });
  xhHang_(rows, function (r) { return r.xpTuan; });
  var out = xhCat_(rows);
  var tren = out.me ? rows.filter(function (r) { return r.hang < out.me.hang; }) : [];
  out.tren = tren.length ? tren[tren.length - 1].xpTuan : null; // XP của bạn ngay trên em
  out.truoc = d.truoc.map(function (p, k) { return { hang: k + 1, bietDanh: bdTen_(hs2[p[0]] || { id: p[0] }), xpTuan: p[1] }; });
  out.tuan = wk; out.pham = truong ? 'truong' : 'lop'; out.lop = st.lop;
  return out;
}

/* =====================================================================
 *  HỌC CÙNG NHAU (Pha 16, docs/spec/pha-16-hoc-cung-nhau.md)
 *  Hỏi đáp theo từng câu trong nhóm (chữ, công thức, ảnh riêng tư), câu cả nhóm hay sai (không tên),
 *  phòng học chung (hẹn giờ cùng làm một đề, so sánh từng câu không tên).
 *  Bạn trong nhóm không thấy điểm, XP hay danh sách câu sai của nhau; em chỉ lộ một câu sai khi chính em hỏi.
 * ===================================================================== */
var HD_HOI_MIN = 10, HD_HOI_MAX = 600, HD_GIANG_MIN = 20, HD_GIANG_MAX = 1500;
var HD_MOI_NGAY = 3;        // Q8: câu hỏi mới mỗi em mỗi ngày
var HD_MO_TOI_DA = 5;       // Q8: câu hỏi đang mở cùng lúc của một em
var HD_TU_DONG = 14;        // Q8: câu hỏi không ai đụng tới 14 ngày thì tự đóng
var HD_DS_MAX = 30;         // thẻ Nhóm: tối đa 30 câu hỏi
var HD_CHUNG_SAI = 5;       // câu cả nhóm hay sai: tối đa 5 câu
var HD_DAU = 60;            // số ký tự đầu câu hiện trong danh sách
var HD_ANH_MAX = 800 * 1024; // ảnh đã nén tối đa 800 KB
var HD_CHUA_GIANG_GIO = 24; // giáo viên: "chưa ai giảng quá 24 giờ"
var HD_CACHE_CS = 600;      // đệm câu cả nhóm hay sai 10 phút
var HD_GV_MAX = 100;
var HD_OFF = 'Hỏi đáp trong nhóm đang tắt.';
var PH_OFF = 'Phòng học chung đang tắt.';
var PH_TRUOC_PHUT = 15, PH_XA_NGAY = 3, PH_MOC_PHUT = 15, PH_GIU_NGAY = 4;
var HD_AN = { CHO_THAY: 'CHO_THAY', THAY_AN: 'THAY_AN', XOA: 'XOA' };
// Từ chỉ cấm trong biệt danh, đề Vật lý có thể gặp (dm = đề-xi-mét, Cl = clo, cc = xăng-ti-mét khối, VL = Vật lý)
var HD_TU_BO = ['chó', 'vãi', 'ngu', 'dm', 'cl', 'cc', 'vl'];

function hdOn_() { if (!nhomOn_()) return false; var v = str_(getSetting_('CHO_HOI_DAP')); return v === '' || yes_(v); }
function phOn_() { if (!nhomOn_()) return false; var v = str_(getSetting_('CHO_PHONG_HOC')); return v === '' || yes_(v); }
function hdXp_() { return nhacSo_('HOI_DAP_XP', 10, 0, 50); }
function hdXpNgay_() { return nhacSo_('HOI_DAP_XP_NGAY', 30, 0, 200); }
/** Cột "thuong" của câu hỏi: "<mã lời giảng>" hoặc "<mã>|<XP thật>" (G-12). */
function hdThuongId_(q) { return str_(q.thuong).split('|')[0]; }
function hdThuongXp_(q) { var p = str_(q.thuong).split('|'); return p.length > 1 ? Math.max(0, Math.round(num_(p[1]))) : hdXp_(); }
/** Cột "chuaHieu": "<lúc>|<mã HS bấm>" (G-10; bản cũ chỉ có lúc). */
function hdChLuc_(q) { return timeOf_(str_(q.chuaHieu).split('|')[0]); }
function hdChAi_(q) { return str_(q.chuaHieu).split('|')[1] || ''; }
/** K-16: chuẩn hóa NFC, đếm theo ký tự thật (emoji = 1), cần có chữ hoặc số. */
function hdChuan_(t) { var s = str_(t).replace(/\r/g, ''); return s.normalize ? s.normalize('NFC') : s; }
function hdDai_(s) { return Array.from(String(s || '')).length; }
function hdCoChu_(s) { return /[0-9A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/.test(String(s || '')); }
/** K-2: có ảnh thật (base64 sau dấu phẩy không rỗng). */
function hdCoAnh_(b64) { return String(b64 || '').replace(/^data:[^,]*,/, '').replace(/\s/g, '').length > 0; }
function hdCan_(st) { if (!hdOn_()) throw new Error(HD_OFF); return st; }
function phCan_(st) { if (!phOn_()) throw new Error(PH_OFF); return st; }
function hdMa_(p, now) { return p + now.toString(36) + Math.floor(Math.random() * 46656).toString(36); }
function hdArr_(v) { var a = parseJson_(v, []); return Array.isArray(a) ? a.map(str_).filter(String) : []; }
function hdGio_(t) { return Utilities.formatDate(new Date(t), TZ, 'HH:mm dd/MM'); }

/* ---------- lọc chữ ---------- */
/** Từ tục: so trọn từ (hoặc cụm từ liền nhau) có dấu, không so bản bỏ dấu để khỏi chặn nhầm chữ gõ không dấu ("lon" = lớn). */
function hdCam_(t) {
  var tu = bdTu_(t);
  if (!tu.length) return false;
  var gop = tu.map(bdGopLap_);
  var them = String(getSetting_('HOI_DAP_TU_CAM') || '').split(/[,;]+/).map(function (x) { return x.trim(); }).filter(String);
  var eq = function (w, a) { return w === a || (BD_TU_THANH.indexOf(a) >= 0 && bdThanh_(w) === bdThanh_(a)); };
  return BD_TU_CAM.filter(function (c) { return HD_TU_BO.indexOf(c) < 0; }).concat(them).some(function (c) {
    var ct = bdTu_(c);
    if (!ct.length) return false;
    for (var i = 0; i + ct.length <= tu.length; i++) {
      var hit = true;
      for (var j = 0; j < ct.length && hit; j++) hit = eq(tu[i + j], ct[j]) || eq(gop[i + j], ct[j]);
      if (hit) return true;
    }
    return false;
  });
}
/** G-3: link, tên miền phổ biến, mạng xã hội; số điện thoại VN (0… hoặc +84…, nhận dấu cách/chấm/gạch). Số vật lý như 300000000 không bị chặn. */
var HD_LINK_RE = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|vn|net|org|me|io|ly|gg|link|info|xyz|site|online|app)\b|\bzalo\b|facebook|\bfb\.|tiktok|instagram|messenger|\bt\.me\b/i;
var HD_SDT_RE = /(?:\+84[ .\-]?|(?:^|[^\d.,])0)(?:[1-9]\d{8}(?!\d)|\d{2,3}[ .\-]\d{3}[ .\-]\d{3,4}(?!\d))/;
/** Thầy duyệt 20/12 (K-10): vẫn so từ có dấu, thêm vài cách viết lách hay gặp (đ.m, đ3o, đ*o, đcm, đkm, vcl). */
var HD_LACH_RE = /(?:^|[^a-z0-9\u00C0-\u1EFF])(?:\u0111[\s.\-_*]+m|\u0111[3*]o|[d\u0111]cm|[d\u0111]km|vcl)(?=$|[^a-z0-9\u00C0-\u1EFF])/i;
/** '' nếu gửi được; không thì lời báo cho em. */
function hdLoiChu_(t) {
  var s = String(t || '');
  if (HD_LINK_RE.test(s)) return 'Lời của em có đường link hoặc tên mạng xã hội. Hỏi đáp chỉ dùng trong web, em bỏ đi nhé.';
  if (HD_SDT_RE.test(s)) return 'Lời của em có số giống số điện thoại. Em bỏ đi nhé.';
  if (hdCam_(s) || HD_LACH_RE.test(s.normalize ? s.normalize('NFC') : s)) return 'Lời của em có từ không phù hợp. Em sửa lại nhé.';
  return '';
}

/* ---------- ảnh riêng tư ---------- */
function hdThuMuc_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('HOI_DAP_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* tạo lại */ } }
  var f = DriveApp.createFolder('Luyện đề — Ảnh hỏi đáp nhóm');
  p.setProperty('HOI_DAP_FOLDER', f.getId());
  return f;
}
/** Lưu ảnh JPEG (base64, đã nén trên máy em) vào thư mục riêng, KHÔNG chia sẻ. → mã file hoặc ''. */
function hdLuuAnh_(b64, ma) {
  var data = String(b64 || '').replace(/^data:[^,]*,/, '').replace(/\s/g, '');
  if (!data) return '';
  if (!/^[A-Za-z0-9+\/]+={0,2}$/.test(data)) throw new Error('Ảnh không đọc được. Em chọn lại ảnh nhé.'); // K-13
  if (data.length > Math.ceil(HD_ANH_MAX / 3) * 4 + 8) throw new Error('Ảnh quá lớn (tối đa 800 KB sau khi nén). Em chụp lại gần hơn hoặc chọn ảnh khác.');
  var bytes;
  try { bytes = Utilities.base64Decode(data); } catch (e) { throw new Error('Ảnh không đọc được.'); }
  if (!bytes || bytes.length < 4) throw new Error('Ảnh không đọc được. Em chọn lại ảnh nhé.');
  if (bytes.length > HD_ANH_MAX) throw new Error('Ảnh quá lớn (tối đa 800 KB sau khi nén).');
  if ((bytes[0] & 255) !== 255 || (bytes[1] & 255) !== 216 || (bytes[2] & 255) !== 255) throw new Error('Ảnh phải là JPEG (trang web tự nén ảnh trước khi gửi).');
  var f = hdThuMuc_().createFile(Utilities.newBlob(bytes, 'image/jpeg', 'hd-' + ma + '.jpg'));
  return f.getId();
}
var HD_ANH_NGAY = 10; // G-5: số ảnh mỗi em mỗi ngày
function hdDemAnh_(sid, now) {
  var d = dayOf_(now);
  var n = hdRows_().filter(function (r) { return str_(r.tu) === sid && str_(r.anh) && dayOf_(timeOf_(r.luc)) === d; }).length;
  if (n >= HD_ANH_NGAY) throw new Error('Hôm nay em đã gửi ' + HD_ANH_NGAY + ' ảnh. Em viết bằng chữ hoặc mai gửi tiếp nhé.');
}
function hdXoaAnh_(id) { if (!id) return; try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* bỏ qua */ } }

/* ---------- câu và luật chặn ---------- */
function hdEid_(ref) { return ref.ex || (ref.q && ref.q.lastIndexOf('#') > 0 ? ref.q.slice(0, ref.q.lastIndexOf('#')) : ''); }
/** Vị trí câu lưu trong hàng hỏi (đủ để hiện nhãn mà không phải đọc lại đề). */
function hdRefOf_(x) {
  var r = x._ref || {};
  return { ex: r.ex || '', q: r.q || '', s: r.s, k: r.k || '', h: r.h || '', a: r.a == null ? '' : String(r.a), n: r.n == null ? null : r.n,
    td: x.nguon.tieuDe || '', stt: x.nguon.stt, l: x.loai, bai: x.bai || '', ch: x.chuong || '', lt: x.nguon.luyenTap ? 1 : 0 };
}
function hdNhan_(ref) {
  ref = ref || {};
  return { phan: PART_NAME_[ref.l] || '', stt: ref.stt || ref.s || '', td: str_(ref.td), bai: str_(ref.bai), ch: str_(ref.ch), lt: !!ref.lt, loai: ref.l || '' };
}
/** Đề mà học sinh chưa được xem lời giải câu của nó (Q2). Đề Luyện tập hiện lời giải ngay thì không chặn khi đang mở. */
function hdDeKhoa_(e, now) {
  if (!examLocked_(e, now)) return false;
  if (e.trangThai === 'NHAP' || loaiDe_(e) !== 'LUYEN_TAP' || !canReveal_(e)) return true;
  var s = parseDate_(e.batDau);
  return !!(s && now < s.getTime());
}
function hdCtxChan_(now) {
  if (MEMO_.__hdch) return MEMO_.__hdch;
  var exams = {}, lock = {}, khoa = {};
  readTable_('DeThi').forEach(function (e) { exams[e.id] = e; if (hdDeKhoa_(e, now)) lock[e.id] = e; });
  readTable_('CauHoi').forEach(function (q) { var k = str_(q.maKho); if (k && lock[q.examId] && !khoa[k]) khoa[k] = lock[q.examId]; });
  return (MEMO_.__hdch = { exams: exams, khoa: khoa, now: now });
}
/** '' nếu câu hỏi nhóm được / xem được lúc này; không thì lý do. */
function hdLyDoChan_(ref, c) {
  var eid = hdEid_(ref), e = eid ? c.exams[eid] : null;
  var lockE = e && hdDeKhoa_(e, c.now) ? e : (ref.k && c.khoa[ref.k]) || null;
  if (!lockE) return '';
  var loai = loaiDe_(lockE), t = parseDate_(lockE.ketThuc);
  if (examStatus_(lockE).open && loai !== 'LUYEN_TAP') {
    return t ? 'Đề còn mở tới ' + hdGio_(t.getTime()) + ' — hỏi nhóm sau giờ này.' : 'Câu thuộc đề ' + (loai === 'THI_DUA' ? 'Thi đua' : 'Kiểm tra') + ' đang mở — hỏi nhóm khi đề đóng.';
  }
  return 'Câu này chưa công bố lời giải — hỏi nhóm khi thầy công bố.';
}
/** Đầu câu ≤ n ký tự, không cắt giữa công thức $…$. */
function hdDau_(t, n) {
  n = n || HD_DAU;
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  var cut = s.slice(0, n);
  if ((cut.match(/\$/g) || []).length % 2) cut = cut.slice(0, cut.lastIndexOf('$'));
  return cut.replace(/\s+\S*$/, '').trim() + '…';
}
/** Mã câu (Sổ tay) từ một bài làm của chính em: rid + stt. */
function hdKeyTuBai_(st, rid, stt) {
  if (!rid || !stt) return '';
  var lt = /^LT/.test(rid);
  var r = rowsWhere_(lt ? 'KetQuaLuyenTap' : 'KetQua', 'id', rid).filter(function (x) { return x.studentId === st.id; })[0];
  if (!r) throw new Error('Không tìm thấy bài làm.');
  var d = parseJson_(r.chiTiet, []).filter(function (x) { return num_(x.s) === stt; })[0];
  if (!d) throw new Error('Không tìm thấy câu trong bài làm.');
  return lt ? str_(d.k || d.q) : str_(d.k || (r.examId + '#' + d.s));
}

/* ---------- đọc hỏi đáp ---------- */
function hdRows_(fresh) { return readTable_('HoiDap', fresh ? { fresh: true } : null); }
function hdTrangThai_(q, now) {
  var t = str_(q.trangThai) || 'MO';
  if (t === 'MO' && timeOf_(q.capNhat || q.luc) < now - HD_TU_DONG * 86400000) return 'DONG';
  return t;
}
function hdTen_(ctx, sid) {
  if (sid === 'GV') return 'Thầy';
  var h = ctx.hs[sid] || (ctx.hsAll || (ctx.hsAll = (function () { var m = {}; readTable_('HocSinh').forEach(function (x) { m[x.id] = x; }); return m; })()))[sid];
  return h ? nhacTen_(h.hoTen) : 'Bạn cũ';
}
function hdNguoi_(ctx, sid, me) {
  var r = ctx.row[sid];
  var o = { ten: hdTen_(ctx, sid), gv: sid === 'GV', toi: sid === me, nhanVat: r ? str_(r.nhanVat) : '', cap: r ? xpLevel_(Math.max(0, num_(r.xp))) : 1 };
  return sid === 'GV' ? o : tdGan_(o, sid, r); // Pha 17: khung vàng, nền tên
}
/** Câu hỏi và lời giảng của nhóm gid (bỏ hàng đã xóa). → { qs:[hàng hỏi], rep:{ mã hỏi: [lời giảng] } } */
function hdNhomRows_(gid, fresh) {
  var qs = [], rep = {};
  hdRows_(fresh).forEach(function (r) {
    if (str_(r.nhom) !== gid || str_(r.an) === HD_AN.XOA) return;
    if (!str_(r.cha)) qs.push(r);
    else (rep[str_(r.cha)] = rep[str_(r.cha)] || []).push(r);
  });
  return { qs: qs, rep: rep };
}
/** Hoạt động cuối của một câu hỏi: { t, tu }. */
function hdCuoi_(q, reps) {
  var best = { t: timeOf_(q.luc), tu: str_(q.tu) };
  (reps || []).forEach(function (r) { var t = timeOf_(r.luc); if (t > best.t) best = { t: t, tu: str_(r.tu) }; });
  var ch = hdChLuc_(q);
  if (ch > best.t) best = { t: ch, tu: str_(q.tu) };
  return best;
}
function hdTomCau_(q, reps, ctx, me, now, xem, c) {
  var ref = parseJson_(q.ref, {}) || {}, tt = hdTrangThai_(q, now), chan = hdLyDoChan_(ref, c);
  var theo = hdArr_(q.theoDoi), hieu = hdArr_(q.hieu), an = !!str_(q.an), cuoi = hdCuoi_(q, reps);
  var giang = (reps || []).filter(function (r) { return str_(r.tu) !== str_(q.tu); });
  return {
    id: str_(q.id), cau: hdNhan_(ref), dau: chan || an ? '' : hdDau_(q.noiDung), an: an, chan: chan,
    tu: hdNguoi_(ctx, str_(q.tu), me), trangThai: tt, soGiang: giang.length, thayGiang: giang.some(function (r) { return str_(r.tu) === 'GV'; }),
    chuaHieu: tt === 'MO' && !!hdChLuc_(q), toiTheoDoi: theo.indexOf(me) >= 0, soTheoDoi: theo.length, toiHieu: hieu.indexOf(me) >= 0,
    luc: hdGio_(timeOf_(q.luc)), cuoi: hdGio_(cuoi.t), moi: !!xem && cuoi.t > xem && cuoi.tu !== me, _t: cuoi.t, _ch: hdChLuc_(q)
  };
}
function hdXepCau_(a, b) {
  var hang = function (x) { return x.trangThai === 'MO' ? (x.chuaHieu ? 0 : 1) : x.trangThai === 'HIEU' ? 2 : 3; };
  return (hang(a) - hang(b)) || (b._t - a._t);
}

/* ---------- câu cả nhóm hay sai ---------- */
function hdChungSai_(gid, ctx, now, moi) {
  var cache = scriptCache_(), ck = 'hdcs_' + gid + '_' + (ctx.mem[gid] || []).map(function (m) { return str_(m.studentId); }).join('.');
  if (cache && !moi) { var hit = parseJson_(cache.get(ck), null); if (hit && Array.isArray(hit.ds)) return hit; }
  var mems = ctx.mem[gid] || [], n = mems.length, out = { ds: [], n: n, qids: [] };
  if (n >= 2) {
    var c = hdCtxChan_(now), dem = {};
    mems.forEach(function (m) {
      var s2 = ctx.hs[str_(m.studentId)];
      if (!s2) return;
      nbCompute_(s2).items.forEach(function (x) {
        if (x.go || x.mau === 'xanh') return;
        if (hdLyDoChan_(hdRefOf_(x), c)) return;
        var d = dem[x.key] || (dem[x.key] = { so: 0, t: 0, x: x });
        d.so++;
        d.t = Math.max(d.t, num_(x._ref && x._ref.t));
      });
    });
    var ds = Object.keys(dem).map(function (k) { return dem[k]; }).filter(function (d) { return d.so >= 2; })
      .sort(function (a, b) { return (b.so - a.so) || (b.t - a.t); }).slice(0, HD_CHUNG_SAI);
    if (ds.length) {
      var res = nbResolve_(ds.map(function (d) { return d.x._ref; }));
      var rctx = { exams: c.exams, blocked: blockedBankIds_(), pool: poolIndex_(), now: now, qsOf: {} };
      out.ds = ds.map(function (d, i) {
        var qid = nbRedoQid_(d.x, rctx);
        if (qid) out.qids.push(qid);
        return { key: d.x.key, cau: hdNhan_(hdRefOf_(d.x)), dau: hdDau_(res[i].q && res[i].q.noiDung), so: d.so, lamDuoc: !!qid };
      });
    }
  }
  if (cache) { try { cache.put(ck, JSON.stringify(out), HD_CACHE_CS); } catch (e) { /* bỏ qua */ } }
  return out;
}

/* ---------- thông báo (trang chủ, chấm đỏ) ---------- */
/** Việc mới của nhóm sau mốc `xem` mà em cần biết, mới nhất trước. */
function hdSuKien_(gid, me, ctx, now, xem) {
  var ev = [], hd = hdOn_(), cau = function (q) { var r = parseJson_(q.ref, {}) || {}; return 'câu ' + (r.stt || r.s || '') + (r.bai ? ' (' + r.bai + ')' : ''); };
  if (hd) {
    var nr = hdNhomRows_(gid), byId = {};
    nr.qs.forEach(function (q) { byId[str_(q.id)] = q; });
    nr.qs.forEach(function (q) {
      var tu = str_(q.tu), tt = hdTrangThai_(q, now), t = timeOf_(q.luc), theo = hdArr_(q.theoDoi);
      if (tu !== me && tt === 'MO' && !str_(q.an) && t > xem && !(nr.rep[str_(q.id)] || []).length) ev.push({ t: t, loai: 'NHO', id: str_(q.id), text: hdTen_(ctx, tu) + ' nhờ nhóm giảng ' + cau(q) });
      var ch = hdChLuc_(q), ai = hdChAi_(q) || tu; // G-10: ghi đúng bạn bấm; người hỏi cũng được báo
      if (ai !== me && tt === 'MO' && ch > xem && (tu === me || theo.indexOf(me) >= 0 || (nr.rep[str_(q.id)] || []).some(function (r) { return str_(r.tu) === me; })))
        ev.push({ t: ch, loai: 'CHUA_HIEU', id: str_(q.id), text: hdTen_(ctx, ai) + ' vẫn chưa hiểu ' + cau(q) });
      (nr.rep[str_(q.id)] || []).forEach(function (r) {
        var rt = timeOf_(r.luc), rtu = str_(r.tu);
        if (rtu !== me && rt > xem && !str_(r.an) && (tu === me || theo.indexOf(me) >= 0)) ev.push({ t: rt, loai: 'GIANG', id: str_(q.id), text: hdTen_(ctx, rtu) + ' vừa giảng ' + cau(q) + ' em hỏi' });
        var hc = timeOf_(r.capNhat);
        if (rtu === me && str_(r.trangThai) === 'HIEU' && hc > xem) {
          var xp = hdThuongId_(q) === str_(r.id) ? hdThuongXp_(q) : 0;
          ev.push({ t: hc, loai: 'HIEU', id: str_(q.id), xp: xp, text: hdTen_(ctx, tu) + ' đã hiểu nhờ em giảng' + (xp ? ' · +' + xp + ' XP' : '') });
        }
      });
    });
  }
  if (phOn_()) {
    phRows_().forEach(function (p) {
      if (str_(p.nhom) !== gid || str_(p.taoBoi) === me) return;
      var tt = phTrangThai_(p, now), t = timeOf_(p.taoLuc);
      if ((tt === 'CHO' || tt === 'MO') && t > xem && hdArr_(p.nhanLoi).indexOf(me) < 0) {
        ev.push({ t: t, loai: 'HEN', id: str_(p.id), text: hdTen_(ctx, str_(p.taoBoi)) + ' hẹn cả nhóm làm ' + str_(p.tieuDe) + ' lúc ' + phNhanGio_(p, now) });
      }
    });
  }
  ev.sort(function (a, b) { return b.t - a.t; });
  return ev;
}
/** Trang chủ (xpSummary_): tối đa 3 việc mới + số việc mới (chấm đỏ trên Thành tích). */
function hdThongBao_(st, now) {
  if (!hdOn_() && !phOn_()) return null;
  var ctx = nhomCtx_(false), gid = ctx.of[st.id];
  if (!gid || (ctx.mem[gid] || []).length < 2) return null;
  var nhan = [];
  if (phOn_()) { try { nhan = phNhan_(st, gid, ctx, now); } catch (e) { nhan = []; } }
  var row = ctx.row[st.id], xem = timeOf_(row && row.hdXem) || 0;
  var ev = hdSuKien_(gid, st.id, ctx, now, xem);
  nhan.forEach(function (x) { ev.unshift({ t: now, loai: 'PHONG_XP', id: x.id, xp: x.xp, text: 'Cả nhóm làm xong đề chung · +' + x.xp + ' XP "Học cùng nhau"' }); });
  if (!ev.length) return null;
  return { moi: ev.length, ds: ev.slice(0, 3).map(function (x) { return { loai: x.loai, id: x.id, text: x.text, xp: x.xp || 0 }; }) };
}
function hdGhiXem_(sid, now) {
  withLock_(function () {
    var r = xpRowOf_(sid, true), o = { hdXem: fmtDateTime_(new Date(now)) };
    if (r) updateRow_('ThanhTich', r._row, o, 'studentId', sid);
    else appendRows_('ThanhTich', [Object.assign({ studentId: sid }, o)]);
  }, 5000);
}
function apiHoiDapDaXem_(req) {
  var st = requireStudent_(req);
  if (!nhomOn_()) throw new Error(NHOM_OFF);
  hdGhiXem_(st.id, Date.now());
  return true;
}

/* ---------- Sổ tay: nút Hỏi nhóm ---------- */
function hdSoTay_(st, items, now) {
  if (!hdOn_()) return null;
  var ctx = nhomCtx_(false), gid = ctx.of[st.id], n = gid ? (ctx.mem[gid] || []).length : 0;
  var out = { coNhom: !!gid && n >= 2, cau: {} };
  if (!out.coNhom) return out;
  var c = hdCtxChan_(now), mo = {};
  hdNhomRows_(gid).qs.forEach(function (q) {
    var tt = hdTrangThai_(q, now), k = str_(q.cau);
    if (tt === 'DONG' && str_(q.tu) !== st.id) return;
    var cur = mo[k];
    if (!cur || (cur.trangThai !== 'MO' && tt === 'MO') || (str_(q.tu) === st.id && !cur.toi)) mo[k] = { id: str_(q.id), trangThai: tt, toi: str_(q.tu) === st.id };
  });
  items.forEach(function (x) {
    var chan = x.go ? 'Câu đã bị gỡ khỏi đề hoặc ngân hàng.' : hdLyDoChan_(hdRefOf_(x), c);
    if (chan || mo[x.key]) out.cau[x.key] = Object.assign({ chan: chan }, mo[x.key] || {});
  });
  return out;
}

/* ---------- API học sinh: hỏi đáp ---------- */
function apiHoiDapNhom_(req) {
  var st = requireStudent_(req);
  if (!nhomOn_()) throw new Error(NHOM_OFF);
  var now = Date.now(), ctx = nhomCtx_(false), gid = ctx.of[st.id], n = gid ? (ctx.mem[gid] || []).length : 0;
  var out = { hoiDap: hdOn_(), phong: phOn_(), coNhom: !!gid, n: n };
  if (!gid || n < 2) return out;
  var row = ctx.row[st.id], xem = timeOf_(row && row.hdXem) || 0;
  if (out.phong) {
    try { out.phongXp = phNhan_(st, gid, ctx, now); } catch (eN) { out.phongXp = []; }
    out.phongView = phView_(st, gid, ctx, now);
  }
  if (out.hoiDap) {
    var c = hdCtxChan_(now), nr = hdNhomRows_(gid);
    var ds = nr.qs.map(function (q) { return hdTomCau_(q, nr.rep[str_(q.id)], ctx, st.id, now, xem, c); }).sort(hdXepCau_);
    out.tong = ds.length;
    out.ds = ds.slice(0, HD_DS_MAX).map(function (x) { delete x._t; delete x._ch; return x; });
    try { out.chungSai = hdChungSai_(gid, ctx, now); delete out.chungSai.qids; } catch (eCs) { out.chungSai = { ds: [], n: n }; try { console.error('hdChungSai_: ' + (eCs && eCs.message || eCs)); } catch (x) { /* bỏ qua */ } }
    out.gioiHan = { ngay: HD_MOI_NGAY, mo: HD_MO_TOI_DA, xp: hdXp_(), xpNgay: hdXpNgay_() };
  }
  if (hdSuKien_(gid, st.id, ctx, now, xem).length) { try { hdGhiXem_(st.id, now); } catch (eX) { /* lần sau */ } }
  return out;
}

function apiHoiDapSoan_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now();
  var key = str_(req.key) || hdKeyTuBai_(st, str_(req.rid), Math.floor(num_(req.stt)));
  var x = nbCompute_(st).items.filter(function (it) { return it.key === key; })[0];
  if (!x) throw new Error('Em chỉ hỏi nhóm được câu em đã làm sai (câu có trong Sổ tay).');
  var ref = hdRefOf_(x), ctx = nhomCtx_(false), gid = ctx.of[st.id], n = gid ? (ctx.mem[gid] || []).length : 0;
  var out = { key: key, cau: hdNhan_(ref), coNhom: !!gid && n >= 2, gioiHan: { min: HD_HOI_MIN, max: HD_HOI_MAX, anh: HD_ANH_MAX } };
  if (!out.coNhom) return out;
  var chan = x.go ? 'Câu đã bị gỡ khỏi đề hoặc ngân hàng.' : hdLyDoChan_(ref, hdCtxChan_(now));
  if (chan) { out.chan = chan; return out; }
  var nr = hdNhomRows_(gid), today = dayOf_(now);
  var cur = nr.qs.filter(function (q) { return str_(q.cau) === key && hdTrangThai_(q, now) === 'MO'; })[0];
  if (cur) out.trung = { id: str_(cur.id), toi: str_(cur.tu) === st.id, ten: hdTen_(ctx, str_(cur.tu)) };
  var mine = nr.qs.filter(function (q) { return str_(q.tu) === st.id; });
  out.conHoi = Math.max(0, HD_MOI_NGAY - mine.filter(function (q) { return dayOf_(timeOf_(q.luc)) === today; }).length);
  out.dangMo = mine.filter(function (q) { return hdTrangThai_(q, now) === 'MO'; }).length;
  var q = nbResolve_([x._ref])[0].q;
  if (q) { out.noiDung = q.noiDung; out.hinhAnh = q.hinhAnh; out.A = q.A; out.B = q.B; out.C = q.C; out.D = q.D; out.loai = q.loai; }
  out.baiLam = ref.a;
  return out;
}

/** Trang câu hỏi. gv: giáo viên (thấy cả lời đang ẩn, ai báo cáo). */
function hdView_(qid, me, now, gv) {
  var ctx = nhomCtx_(false), all = hdRows_();
  var q = all.filter(function (r) { return str_(r.id) === qid && !str_(r.cha); })[0];
  if (!q || str_(q.an) === HD_AN.XOA) throw new Error('Câu hỏi này không còn.');
  var gid = str_(q.nhom);
  if (!gv && ctx.of[me] !== gid) throw new Error('Em chỉ xem được câu hỏi của nhóm em.');
  var ref = parseJson_(q.ref, {}) || {}, tt = hdTrangThai_(q, now), chan = hdLyDoChan_(ref, hdCtxChan_(now));
  var theo = hdArr_(q.theoDoi), hieu = hdArr_(q.hieu), laHoi = str_(q.tu) === me, laTheo = theo.indexOf(me) >= 0;
  var g = ctx.byId[gid];
  var out = { id: qid, cau: hdNhan_(ref), trangThai: tt, chan: chan, nhom: g ? { ten: str_(g.ten), lop: str_(g.lop) } : null, soTheoDoi: theo.length,
    theoDoi: theo.map(function (s) { return hdTen_(ctx, s); }), soHieu: hieu.length, toiHieu: hieu.indexOf(me) >= 0 };
  if (!chan && !gv && laHoi === false && ref.k) { // Pha 18, KT-2: câu của đề thi thử em chưa làm → chưa xem được đáp án, lời giảng
    var toi = activeStudents_().filter(function (x) { return x.id === me; })[0];
    if (toi && nrCauGiu_(toi, rowsWhere_('KetQuaLuyenTap', 'studentId', me)).indexOf(str_(ref.k)) >= 0) out.chan = chan = 'Câu này nằm trong đề thi thử tuần em chưa làm. Em làm đề thi thử trước, rồi xem lời giải và lời giảng.';
  }
  if (chan && !gv) { out.khoa = true; return out; }
  var res = nbResolve_([ref])[0];
  if (res.q) {
    var cq = res.q;
    out.noiDung = cq.noiDung; out.hinhAnh = cq.hinhAnh; out.A = cq.A; out.B = cq.B; out.C = cq.C; out.D = cq.D; out.loai = cq.loai;
    out.dapAn = cq.dapAn; out.loiGiai = cq.loiGiai;
  } else out.cauGo = true;
  if (laHoi) out.baiLam = ref.a;
  var tin = function (r, laCau) {
    var an = str_(r.an), tu = str_(r.tu);
    var o = { id: str_(r.id), tu: hdNguoi_(ctx, tu, me), luc: hdGio_(timeOf_(r.luc)), toi: tu === me };
    if (an && !gv) { o.an = true; o.anNote = an === HD_AN.CHO_THAY ? 'Lời này đang ẩn: có bạn báo cáo, chờ thầy xem.' : 'Thầy đã ẩn lời này.'; return o; }
    o.noiDung = str_(r.noiDung); o.coAnh = !!str_(r.anh);
    if (gv) { o.an = an; o.baoCao = hdArr_(r.baoCao).map(function (s) { return hdTen_(ctx, s.split('@')[0]); }); }
    if (!laCau) { o.hieu = str_(r.trangThai) === 'HIEU'; o.duocXp = hdThuongId_(q) === str_(r.id) && hdThuongXp_(q) > 0; if (o.duocXp) o.xp = hdThuongXp_(q); } // K-7: chỉ khi thật sự được XP
    o.baoCaoDuoc = !gv && tu !== me && tu !== 'GV';
    o.hieuDuoc = !gv && !laCau && tu !== me && (laHoi || laTheo) && tt !== 'DONG';
    return o;
  };
  out.hoi = tin(q, true);
  out.giang = all.filter(function (r) { return str_(r.cha) === qid && str_(r.an) !== HD_AN.XOA; })
    .sort(function (a, b) { return timeOf_(a.luc) - timeOf_(b.luc); }).map(function (r) { return tin(r, false); });
  out.quyen = gv ? { giang: true } : {
    giang: tt !== 'DONG', dong: laHoi && tt !== 'DONG', theoDoi: !laHoi && !laTheo && tt === 'MO',
    chuaHieu: (laHoi || laTheo) && tt !== 'DONG' && out.giang.length > 0
  };
  out.gioiHan = { min: HD_GIANG_MIN, max: HD_GIANG_MAX, xp: hdXp_() };
  return out;
}
function apiHoiDapXem_(req) {
  var st = hdCan_(requireStudent_(req));
  return hdView_(str_(req.id), st.id, Date.now(), false);
}

/** Kiểm câu hỏi qid (khi ghi, trong khóa): em ở đúng nhóm, câu chưa xóa. → { q, rows, ctx } */
function hdLayCau_(qid, st, fresh) {
  var rows = hdRows_(fresh), ctx = nhomCtx_(fresh);
  var q = rows.filter(function (r) { return str_(r.id) === qid && !str_(r.cha); })[0];
  if (!q || str_(q.an) === HD_AN.XOA) throw new Error('Câu hỏi này không còn.');
  if (st && ctx.of[st.id] !== str_(q.nhom)) throw new Error('Em chỉ làm được việc này với câu hỏi của nhóm em.');
  return { q: q, rows: rows, ctx: ctx };
}

function apiHoiDapHoi_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), noiDung = hdChuan_(req.noiDung);
  if (hdDai_(noiDung) < HD_HOI_MIN || !hdCoChu_(noiDung)) throw new Error('Em viết rõ chỗ chưa hiểu (ít nhất ' + HD_HOI_MIN + ' ký tự).');
  if (hdDai_(noiDung) > HD_HOI_MAX) throw new Error('Câu hỏi tối đa ' + HD_HOI_MAX + ' ký tự.');
  var loi = hdLoiChu_(noiDung);
  if (loi) throw new Error(loi);
  var key = str_(req.key);
  var x = nbCompute_(st).items.filter(function (it) { return it.key === key; })[0];
  if (!x) throw new Error('Em chỉ hỏi nhóm được câu em đã làm sai (câu có trong Sổ tay).');
  if (x.go) throw new Error('Câu đã bị gỡ khỏi đề hoặc ngân hàng.');
  var ref = hdRefOf_(x), chan = hdLyDoChan_(ref, hdCtxChan_(now));
  if (chan) throw new Error(chan);
  var c0 = nhomCtx_(false), g0 = c0.of[st.id];
  if (!g0 || (c0.mem[g0] || []).length < 2) throw new Error('Em vào nhóm (từ 2 bạn) để hỏi bạn nhé.');
  if (hdCoAnh_(req.anh)) hdDemAnh_(st.id, now); // G-5: kiểm quyền + trần ảnh trước khi lưu ảnh lên Drive
  var id = hdMa_('H', now), anh = hdCoAnh_(req.anh) ? hdLuuAnh_(req.anh, id) : '';
  try {
    var kq = withLock_(function () {
      var ctx = nhomCtx_(true), gid = ctx.of[st.id];
      if (!gid || (ctx.mem[gid] || []).length < 2) throw new Error('Em vào nhóm (từ 2 bạn) để hỏi bạn nhé.');
      var nr = hdNhomRows_(gid, true), today = dayOf_(now);
      var cur = nr.qs.filter(function (q) { return str_(q.cau) === key && hdTrangThai_(q, now) === 'MO'; })[0];
      if (cur) {
        var th0 = hdArr_(cur.theoDoi); // G-11: hỏi trùng → em theo dõi chung câu đó
        if (str_(cur.tu) !== st.id && th0.indexOf(st.id) < 0) { th0.push(st.id); updateRow_('HoiDap', cur._row, { theoDoi: JSON.stringify(th0) }, 'id', str_(cur.id)); }
        return { trung: str_(cur.id) };
      }
      var mine = hdRows_().filter(function (r) { return str_(r.tu) === st.id && !str_(r.cha); });
      if (mine.filter(function (q) { return dayOf_(timeOf_(q.luc)) === today; }).length >= HD_MOI_NGAY) throw new Error('Hôm nay em đã hỏi ' + HD_MOI_NGAY + ' câu. Mai hỏi tiếp nhé.');
      if (mine.filter(function (q) { return str_(q.nhom) === gid && str_(q.an) !== HD_AN.XOA && hdTrangThai_(q, now) === 'MO'; }).length >= HD_MO_TOI_DA) /* K-3: chỉ tính câu của nhóm hiện tại */ throw new Error('Em đang có ' + HD_MO_TOI_DA + ' câu hỏi chưa xong. Bấm "Hiểu rồi" hoặc đóng bớt câu cũ rồi hỏi tiếp.');
      var luc = fmtDateTime_(new Date(now));
      appendRows_('HoiDap', [{ id: id, luc: luc, nhom: gid, tu: st.id, cha: '', cau: key, ref: JSON.stringify(ref), noiDung: noiDung, anh: anh,
        trangThai: 'MO', theoDoi: '', hieu: '', thuong: '', chuaHieu: '', baoCao: '', an: '', capNhat: luc }]);
      return { id: id };
    });
  } catch (e) { hdXoaAnh_(anh); throw e; }
  if (kq.trung) { hdXoaAnh_(anh); return { trung: kq.trung, view: hdView_(kq.trung, st.id, now, false) }; }
  return hdView_(id, st.id, now, false);
}

/** Thêm một lời giảng (học sinh hoặc 'GV'). */
function hdThemGiang_(qid, tu, st, noiDung, anhB64, now) {
  if (st) { // G-5: kiểm trước khi lưu ảnh
    var q0 = hdLayCau_(qid, st, false).q;
    if (hdTrangThai_(q0, now) === 'DONG') throw new Error('Câu hỏi đã đóng.');
    if (hdCoAnh_(anhB64)) hdDemAnh_(st.id, now);
  }
  var id = hdMa_('G', now), anh = hdCoAnh_(anhB64) ? hdLuuAnh_(anhB64, id) : '';
  try {
    withLock_(function () {
      var o = hdLayCau_(qid, st, true), q = o.q;
      if (st && hdTrangThai_(q, now) === 'DONG') throw new Error('Câu hỏi đã đóng.'); // G-7: thầy vẫn giảng được câu đã đóng
      if (st && hdLyDoChan_(parseJson_(q.ref, {}) || {}, hdCtxChan_(now))) throw new Error('Câu này đang nằm trong đề đang mở — tạm chưa giảng được.');
      var luc = fmtDateTime_(new Date(now));
      appendRows_('HoiDap', [{ id: id, luc: luc, nhom: str_(q.nhom), tu: tu, cha: qid, cau: str_(q.cau), ref: '', noiDung: noiDung, anh: anh,
        trangThai: '', theoDoi: '', hieu: '', thuong: '', chuaHieu: '', baoCao: '', an: '', capNhat: luc }]);
      updateRow_('HoiDap', q._row, { capNhat: luc }, 'id', str_(q.id));
    });
  } catch (e) { hdXoaAnh_(anh); throw e; }
  return id;
}
function apiHoiDapGiang_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), noiDung = hdChuan_(req.noiDung), coAnh = hdCoAnh_(req.anh); // K-2: ảnh rỗng không tính là có ảnh
  if (hdDai_(noiDung) > HD_GIANG_MAX) throw new Error('Lời giảng tối đa ' + HD_GIANG_MAX + ' ký tự.');
  if (!coAnh && (hdDai_(noiDung) < HD_GIANG_MIN || !hdCoChu_(noiDung))) throw new Error('Lời giảng cần có ảnh hoặc ít nhất ' + HD_GIANG_MIN + ' ký tự, để bạn hiểu được.');
  var loi = noiDung ? hdLoiChu_(noiDung) : '';
  if (loi) throw new Error(loi);
  hdThemGiang_(str_(req.id), st.id, st, noiDung, req.anh, now);
  return hdView_(str_(req.id), st.id, now, false);
}

function apiHoiDapHieu_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), gid = str_(req.id), qid = '';
  var thuong = withLock_(function () {
    var rows = hdRows_(true);
    var r = rows.filter(function (x) { return str_(x.id) === gid && str_(x.cha); })[0];
    if (!r || str_(r.an)) throw new Error('Lời giảng này không còn.');
    qid = str_(r.cha);
    var o = hdLayCau_(qid, st, true), q = o.q;
    var theo = hdArr_(q.theoDoi), hieu = hdArr_(q.hieu), laHoi = str_(q.tu) === st.id;
    if (!laHoi && theo.indexOf(st.id) < 0) throw new Error('Chỉ bạn hỏi (hoặc bạn bấm "Mình cũng chưa hiểu") mới bấm Hiểu rồi.');
    if (str_(r.tu) === st.id) throw new Error('Em không tự bấm Hiểu rồi cho lời giảng của mình.');
    if (hdTrangThai_(q, now) === 'DONG') throw new Error('Câu hỏi đã đóng.');
    var luc = fmtDateTime_(new Date(now));
    if (str_(r.trangThai) !== 'HIEU') updateRow_('HoiDap', r._row, { trangThai: 'HIEU', capNhat: luc }, 'id', gid);
    if (hieu.indexOf(st.id) < 0) hieu.push(st.id);
    var sua = { hieu: JSON.stringify(hieu), capNhat: luc };
    if (laHoi) { sua.trangThai = 'HIEU'; sua.chuaHieu = ''; }
    var tu = str_(r.tu), ng = tu !== 'GV' ? findStudent_(tu) : null; // K-15: bạn đã bị khóa không giữ suất XP
    var cho = !str_(q.thuong) && !!ng && ng.trangThai !== 'KHOA' && tu !== str_(q.tu) && hdXp_() > 0 && hdXpNgay_() >= hdXp_(); // G-1
    if (cho) sua.thuong = gid;
    updateRow_('HoiDap', q._row, sua, 'id', qid);
    return cho ? tu : '';
  });
  if (thuong) {
    var nguoi = findStudent_(thuong);
    if (nguoi && nguoi.trangThai !== 'KHOA') {
      var xp = hdXp_(), lim = Math.floor(hdXpNgay_() / xp);
      var res = lim >= 1 ? xpAward_(nguoi, [{ ma: 'GIANG', nguon: 'HD:' + qid, xp: xp, lim: lim }], now, { once: 'hd_' + qid }) : null;
      var got = res ? (res.cong || []).filter(function (c) { return c.ma === 'GIANG'; })[0] : null;
      try { // G-12: ghi số XP thật (hết trần ngày → 0) để thông báo đúng
        withLock_(function () {
          var q2 = hdRows_(true).filter(function (x) { return str_(x.id) === qid; })[0];
          if (q2 && hdThuongId_(q2) === gid) updateRow_('HoiDap', q2._row, { thuong: gid + '|' + (got ? got.xp : 0) }, 'id', qid);
        }, 5000);
      } catch (e) { /* chỉ để hiện thông báo */ }
    }
  }
  return hdView_(qid, st.id, now, false);
}

function apiHoiDapChuaHieu_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), qid = str_(req.id);
  withLock_(function () {
    var q = hdLayCau_(qid, st, true).q, laHoi = str_(q.tu) === st.id;
    if (!laHoi && hdArr_(q.theoDoi).indexOf(st.id) < 0) throw new Error('Chỉ bạn hỏi (hoặc bạn bấm "Mình cũng chưa hiểu") mới bấm được.');
    if (hdTrangThai_(q, now) === 'DONG') throw new Error('Câu hỏi đã đóng.');
    var luc = fmtDateTime_(new Date(now));
    var sua = { chuaHieu: luc + '|' + st.id, capNhat: luc, hieu: JSON.stringify(hdArr_(q.hieu).filter(function (s) { return s !== st.id; })) };
    if (laHoi) sua.trangThai = 'MO';
    updateRow_('HoiDap', q._row, sua, 'id', qid);
  });
  return hdView_(qid, st.id, now, false);
}

function apiHoiDapTheoDoi_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), qid = str_(req.id);
  withLock_(function () {
    var q = hdLayCau_(qid, st, true).q;
    if (str_(q.tu) === st.id) throw new Error('Đây là câu em hỏi.');
    if (hdTrangThai_(q, now) !== 'MO') throw new Error('Câu hỏi này đã xong.');
    var theo = hdArr_(q.theoDoi);
    if (theo.indexOf(st.id) < 0) { theo.push(st.id); updateRow_('HoiDap', q._row, { theoDoi: JSON.stringify(theo) }, 'id', qid); }
  });
  return hdView_(qid, st.id, now, false);
}

function apiHoiDapDong_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), qid = str_(req.id);
  withLock_(function () {
    var q = hdLayCau_(qid, null, true).q; // K-3: đã rời nhóm vẫn đóng được câu mình hỏi
    if (str_(q.tu) !== st.id) throw new Error('Chỉ bạn hỏi mới đóng được câu hỏi.');
    if (str_(q.trangThai) !== 'DONG') updateRow_('HoiDap', q._row, { trangThai: 'DONG', capNhat: fmtDateTime_(new Date(now)) }, 'id', qid);
  });
  return hdView_(qid, st.id, now, false);
}

/** Q6: một bạn báo cáo là lời đó (cả ảnh) ẩn với cả nhóm ngay, chờ thầy xem. */
function apiHoiDapBaoCao_(req) {
  var st = hdCan_(requireStudent_(req));
  var now = Date.now(), id = str_(req.id), qid = '';
  withLock_(function () {
    var rows = hdRows_(true), r = rows.filter(function (x) { return str_(x.id) === id; })[0];
    if (!r || str_(r.an) === HD_AN.XOA) throw new Error('Lời này không còn.');
    qid = str_(r.cha) || id;
    hdLayCau_(qid, st, false);
    if (str_(r.tu) === st.id) throw new Error('Em không báo cáo lời của chính mình được.');
    if (str_(r.tu) === 'GV') throw new Error('Đây là lời của thầy cô. Có gì chưa rõ em hỏi trực tiếp thầy cô nhé.'); // G-8
    var bc = hdArr_(r.baoCao);
    if (bc.some(function (s) { return s.split('@')[0] === st.id; })) return;
    bc.push(st.id + '@' + fmtDateTime_(new Date(now)));
    var sua = { baoCao: JSON.stringify(bc) };
    if (!str_(r.an)) sua.an = HD_AN.CHO_THAY;
    updateRow_('HoiDap', r._row, sua, 'id', id);
  });
  return hdView_(qid, st.id, now, false);
}

/** Ảnh của một lời (base64): chỉ bạn trong nhóm của câu hỏi và giáo viên. */
function apiHoiDapAnh_(req) {
  var u = requireUser_(req);
  var gv = u.role === 'teacher', now = Date.now(), id = str_(req.id);
  if (!gv) hdCan_(u.student);
  var r = hdRows_().filter(function (x) { return str_(x.id) === id; })[0];
  if (!r || !str_(r.anh) || str_(r.an) === HD_AN.XOA) throw new Error('Ảnh không còn.');
  if (!gv) {
    if (str_(r.an)) throw new Error('Lời này đang ẩn.');
    var o = hdLayCau_(str_(r.cha) || id, u.student, false);
    if (str_(o.q.an) === HD_AN.XOA) throw new Error('Ảnh không còn.');
    if (hdLyDoChan_(parseJson_(o.q.ref, {}) || {}, hdCtxChan_(now))) throw new Error('Câu này đang nằm trong đề đang mở.');
  }
  var b;
  try { b = DriveApp.getFileById(str_(r.anh)).getBlob(); } catch (e) { throw new Error('Ảnh không còn trên Drive.'); }
  return { mime: 'image/jpeg', b64: Utilities.base64Encode(b.getBytes()) };
}

/* ---------- phòng học chung ---------- */
function phRows_(fresh) { return readTable_('NhomPhong', fresh ? { fresh: true } : null); }
function phHet_(p) {
  var d = dayOf_(timeOf_(p.gio)).split('-').map(Number);
  return Date.UTC(d[0], d[1] - 1, d[2], 23 - 7, 59, 59, 999);
}
function phTrangThai_(p, now) {
  if (str_(p.trangThai) === 'HUY') return 'HUY';
  if (now < timeOf_(p.gio)) return 'CHO';
  return now <= phHet_(p) ? 'MO' : 'XONG';
}
function phNhanGio_(p, now) {
  var t = timeOf_(p.gio), d = dayOf_(t), h = Utilities.formatDate(new Date(t), TZ, 'HH:mm');
  if (d === dayOf_(now)) return h + ' hôm nay';
  if (d === nvAddDays_(dayOf_(now), 1)) return h + ' mai';
  return h + ' ' + Utilities.formatDate(new Date(t), TZ, 'dd/MM');
}
function phBaiNop_(pid, fresh) {
  if (fresh) Object.keys(MEMO_).forEach(function (k) { if (k.indexOf('__rw_KetQuaLuyenTap') === 0 || k === '__si_KetQuaLuyenTap') delete MEMO_[k]; });
  return rowsWhere_('KetQuaLuyenTap', 'examId', pid).filter(function (r) { return str_(r.kieu) === 'PHONG'; });
}
function phDaNop_(pid, sid, fresh) { return phBaiNop_(pid, fresh).some(function (r) { return str_(r.studentId) === sid; }); }
/** G-6: chỉ tính bài bắt đầu trước khi phòng đóng và nộp trong thời gian làm (+5 phút) sau đó. */
function phHopLe_(p, rows, nghiem) {
  var het = phHet_(p), tre = (Math.max(5, num_(p.phut) || 10) + 5) * 60000;
  return rows.filter(function (r) { var b = timeOf_(r.batDauLuc), n = timeOf_(r.nopLuc); return (!b || b <= het) && (!n || n <= het + tre) && (!nghiem || phNghiemTuc_(p, r)); });
}
/** Khách hàng Pha 16: bài đề chung chỉ tính "cùng làm xong" khi đạt luật XP luyện tập (làm ≥ nửa số câu, ≥ 1/3 thời gian, đúng ≥ 1/3). */
function phNghiemTuc_(p, r) {
  var ct = parseJson_(r.chiTiet, null);
  if (!Array.isArray(ct)) return true; // hàng cũ không có chi tiết
  var items = ct.map(function (d) {
    var a = d.a, co = a != null && a !== '' && !(typeof a === 'object' && !Object.keys(a).length);
    return { answered: co, correct: num_(d.c) === 1 };
  });
  var dur = Math.max(5, num_(p.phut) || 10) * 60;
  return !xpSerious_(items, num_(r.thoiGianGiay), dur) && xpDuDung_(items);
}
/** Trong khóa: hủy mọi lời hẹn còn chờ (khi giáo viên tắt phòng học chung / nhóm). */
function phHuyCho_() {
  if (!ss_().getSheetByName('NhomPhong')) return;
  var now = Date.now();
  phRows_(true).forEach(function (p) { if (phTrangThai_(p, now) === 'CHO') updateRow_('NhomPhong', p._row, { trangThai: 'HUY' }, 'id', str_(p.id)); });
}
function phSoNop_(rows) { var m = {}; rows.forEach(function (r) { m[str_(r.studentId)] = 1; }); return Object.keys(m); }
function phDuThuong_(soNop, n) { return soNop >= 2 && soNop >= Math.ceil(n / 2); }

function phView_(st, gid, ctx, now) {
  var n = (ctx.mem[gid] || []).length;
  var ds = phRows_().filter(function (p) { return str_(p.nhom) === gid && str_(p.trangThai) !== 'HUY'; })
    .sort(function (a, b) { return timeOf_(b.gio) - timeOf_(a.gio); });
  var p = ds.filter(function (x) { var t = phTrangThai_(x, now); return t === 'CHO' || t === 'MO'; }).pop() || null;
  var out = { henDuoc: !ds.some(function (x) { return phTrangThai_(x, now) === 'CHO'; }), n: n, xp: XP_LUAT.PHONG, cur: null }; // G-14
  if (!p) p = ds.filter(function (x) { return phTrangThai_(x, now) === 'XONG' && now - phHet_(x) < 86400000; })[0] || null;
  if (!p) return out;
  var nop = phSoNop_(phBaiNop_(str_(p.id))), nhan = hdArr_(p.nhanLoi), tt = phTrangThai_(p, now);
  out.cur = {
    id: str_(p.id), kieu: str_(p.kieu), tieuDe: str_(p.tieuDe), soCau: hdArr_(p.qids).length, phut: num_(p.phut),
    gio: timeOf_(p.gio), gioTxt: phNhanGio_(p, now), het: Utilities.formatDate(new Date(phHet_(p)), TZ, 'HH:mm'), trangThai: tt,
    taoBoi: hdTen_(ctx, str_(p.taoBoi)), toiTao: str_(p.taoBoi) === st.id, nhanLoi: nhan.map(function (s) { return s === st.id ? 'em' : hdTen_(ctx, s); }),
    toiNhan: nhan.indexOf(st.id) >= 0, soNop: nop.length, daNop: nop.indexOf(st.id) >= 0, duThuong: phDuThuong_(phSoNop_(phHopLe_(p, phBaiNop_(str_(p.id)), true)).length, n),
    daThuong: hdArr_(p.thuong).indexOf(st.id) >= 0, huyDuoc: str_(p.taoBoi) === st.id && tt === 'CHO'
  };
  return out;
}

/** Nhận thưởng "Học cùng nhau" cho các phòng em đã nộp mà nay đủ bạn làm xong. → [{id, xp}] */
function phNhan_(st, gid, ctx, now) {
  var n = (ctx.mem[gid] || []).length, out = [];
  var ds = phRows_().filter(function (p) {
    return str_(p.nhom) === gid && str_(p.trangThai) !== 'HUY' && phTrangThai_(p, now) !== 'CHO' && now - timeOf_(p.gio) < PH_GIU_NGAY * 86400000 && hdArr_(p.thuong).indexOf(st.id) < 0;
  });
  ds.forEach(function (p) {
    var pid = str_(p.id), nop = phSoNop_(phHopLe_(p, phBaiNop_(pid), true));
    if (nop.indexOf(st.id) < 0 || !phDuThuong_(nop.length, n)) return;
    var moi = false; // G-9: đánh dấu đã thưởng trước rồi mới cộng XP
    try {
      withLock_(function () {
        var cur = phRows_(true).filter(function (x) { return str_(x.id) === pid; })[0];
        if (!cur) return;
        var th = hdArr_(cur.thuong);
        if (th.indexOf(st.id) >= 0) return;
        th.push(st.id);
        updateRow_('NhomPhong', cur._row, { thuong: JSON.stringify(th) }, 'id', pid);
        moi = true;
      }, 5000);
    } catch (e) { return; }
    if (!moi) return;
    var res = xpAward_(st, [{ ma: 'PHONG', nguon: 'PH:' + pid }], now, { once: 'ph_' + pid + '_' + st.id });
    if (!res) return;
    var got = (res.cong || []).filter(function (c) { return c.ma === 'PHONG'; })[0];
    if (got && got.xp) out.push({ id: pid, xp: got.xp });
  });
  return out;
}

/** Sau khi em nộp đề chung: thưởng (nếu đủ bạn) + số liệu cho trang kết quả. */
function phSauNop_(st, pid, now) {
  var ctx = nhomCtx_(false), gid = ctx.of[st.id];
  var p = phRows_().filter(function (x) { return str_(x.id) === pid; })[0];
  if (!p) return null;
  var nhan = gid === str_(p.nhom) ? phNhan_(st, gid, ctx, now) : [];
  var all = phBaiNop_(pid, true), nop = phSoNop_(phHopLe_(p, all)), nt = phSoNop_(phHopLe_(p, all, true)), n = gid ? (ctx.mem[gid] || []).length : 0;
  return { id: pid, tieuDe: str_(p.tieuDe), soNop: nop.length, n: n, xp: nhan.filter(function (x) { return x.id === pid; }).reduce(function (a, x) { return a + x.xp; }, 0),
    duThuong: phDuThuong_(nt.length, n), canThem: Math.max(0, Math.max(2, Math.ceil(n / 2)) - nt.length), emTinh: nt.indexOf(st.id) >= 0 };
}

/** Bộ câu đề nhanh một bài (luật Đề nhanh có sẵn), chọn một lần khi hẹn. */
function phChonNhanh_(st, bai) {
  var cand = practiceCandidates_(st), conf = quickConf_();
  var want = { TN: conf.TN, DS: conf.DS, TL: conf.TL };
  var scope = cand.filter(function (x) { return x.bai === bai; });
  if (!scope.length) throw new Error('Bài này chưa có câu luyện tập. Em chọn bài khác nhé.');
  var lam = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id), done = practiceDone_(lam), taken = {};
  nrCauGiu_(st, lam).forEach(function (m) { done[m] = 2; }); // Pha 18, KT-5: câu của đề thi thử để sau cùng
  var got = pickPractice_(scope, want, done, taken), ch = scope[0].chuong, lack = {};
  ['TN', 'DS', 'TL'].forEach(function (t) { lack[t] = Math.max(0, want[t] - got[t].length); });
  if (ch != null && (lack.TN || lack.DS || lack.TL)) {
    var more = pickPractice_(cand.filter(function (x) { return x.chuong === ch; }), lack, done, taken);
    ['TN', 'DS', 'TL'].forEach(function (t) { got[t] = got[t].concat(more[t]); });
  }
  return { qids: got.TN.concat(got.DS, got.TL), phut: conf.phut };
}

function apiPhongHen_(req) {
  var st = phCan_(requireStudent_(req));
  var now = Date.now(), kieu = str_(req.kieu).toUpperCase(), gio = Math.round(num_(req.gio));
  if (kieu !== 'BAI' && kieu !== 'CHUNG_SAI') throw new Error('Kiểu đề không hợp lệ.');
  if (!gio || gio % (PH_MOC_PHUT * 60000)) throw new Error('Giờ hẹn theo mốc ' + PH_MOC_PHUT + ' phút.');
  if (gio < now + (PH_TRUOC_PHUT - 1) * 60000) throw new Error('Hẹn từ ' + PH_TRUOC_PHUT + ' phút sau trở đi, để các bạn kịp biết.');
  if (gio > now + PH_XA_NGAY * 86400000) throw new Error('Hẹn trong ' + PH_XA_NGAY + ' ngày tới thôi nhé.');
  var ctx = nhomCtx_(false), gid = ctx.of[st.id];
  if (!gid || (ctx.mem[gid] || []).length < 2) throw new Error('Nhóm cần ít nhất 2 bạn mới hẹn làm đề chung.');
  var bo, tieuDe, bai = '';
  if (kieu === 'BAI') {
    requirePracticeOn_();
    bai = str_(req.bai);
    if (!bai) throw new Error('Chọn một bài cho đề nhanh.');
    bo = phChonNhanh_(st, bai);
    tieuDe = 'Đề nhanh ' + bo.phut + ' phút — ' + bai;
  } else {
    var cs = hdChungSai_(gid, ctx, now, true);
    if (!cs.qids.length) throw new Error('Nhóm chưa có câu cả nhóm hay sai làm lại được.');
    bo = { qids: cs.qids, phut: Math.max(10, cs.qids.length * 2) };
    tieuDe = 'Câu cả nhóm hay sai (' + cs.qids.length + ' câu)';
  }
  if (!bo.qids.length) throw new Error('Chưa có câu nào phù hợp. Chọn bài khác nhé.');
  withLock_(function () {
    var c2 = nhomCtx_(true);
    if (c2.of[st.id] !== gid) throw new Error('Em không còn ở nhóm này.');
    var dang = phRows_(true).filter(function (p) { return str_(p.nhom) === gid && str_(p.trangThai) !== 'HUY' && phTrangThai_(p, now) === 'CHO'; })[0]; // G-14: chỉ 1 phòng đang chờ
    if (dang) throw new Error('Nhóm đang có lời hẹn ' + phNhanGio_(dang, now) + '. Làm xong (hoặc hủy) rồi hẹn tiếp nhé.');
    var trung = phRows_(true).filter(function (p) { return str_(p.nhom) === gid && str_(p.trangThai) !== 'HUY' && dayOf_(timeOf_(p.gio)) === dayOf_(gio) && phTrangThai_(p, now) !== 'XONG'; })[0];
    if (trung) throw new Error('Ngày đó nhóm đã có đề chung ' + phNhanGio_(trung, now) + '. Hẹn ngày khác nhé.');
    appendRows_('NhomPhong', [{ id: hdMa_('P', now), nhom: gid, taoBoi: st.id, taoLuc: fmtDateTime_(new Date(now)), gio: fmtDateTime_(new Date(gio)),
      kieu: kieu, bai: bai, tieuDe: tieuDe, qids: JSON.stringify(bo.qids), phut: bo.phut, nhanLoi: JSON.stringify([st.id]), trangThai: '', thuong: '' }]); // G-15
  });
  return phView_(st, gid, nhomCtx_(false), now);
}

/** Phòng pid của nhóm em (kiểm trong khóa khi fresh). */
function phLay_(pid, st, fresh) {
  var ctx = nhomCtx_(fresh), p = phRows_(fresh).filter(function (x) { return str_(x.id) === pid; })[0];
  if (!p || str_(p.trangThai) === 'HUY') throw new Error('Lời hẹn này không còn.');
  if (ctx.of[st.id] !== str_(p.nhom)) throw new Error('Đây không phải lời hẹn của nhóm em.');
  return { p: p, ctx: ctx };
}
function apiPhongNhanLoi_(req) {
  var st = phCan_(requireStudent_(req));
  var now = Date.now(), pid = str_(req.id), gid = '';
  withLock_(function () {
    var o = phLay_(pid, st, true), p = o.p, tt = phTrangThai_(p, now);
    gid = str_(p.nhom);
    if (tt === 'XONG') throw new Error('Phòng đã đóng.');
    var nhan = hdArr_(p.nhanLoi);
    if (nhan.indexOf(st.id) < 0) { nhan.push(st.id); updateRow_('NhomPhong', p._row, { nhanLoi: JSON.stringify(nhan) }, 'id', pid); }
  });
  return phView_(st, gid, nhomCtx_(false), now);
}
function apiPhongHuy_(req) {
  var st = phCan_(requireStudent_(req));
  var now = Date.now(), pid = str_(req.id), gid = '';
  withLock_(function () {
    var p = phLay_(pid, st, true).p;
    gid = str_(p.nhom);
    if (str_(p.taoBoi) !== st.id) throw new Error('Chỉ bạn hẹn mới hủy được.');
    if (phTrangThai_(p, now) !== 'CHO') throw new Error('Đề đã mở, không hủy được nữa.');
    updateRow_('NhomPhong', p._row, { trangThai: 'HUY' }, 'id', pid);
  });
  return phView_(st, gid, nhomCtx_(false), now);
}
function apiPhongBatDau_(req) {
  var st = phCan_(requireStudent_(req));
  var now = Date.now(), pid = str_(req.id);
  var p = phLay_(pid, st, false).p, tt = phTrangThai_(p, now);
  if (tt === 'CHO') throw new Error('Đề chung mở lúc ' + phNhanGio_(p, now) + '.');
  if (tt === 'XONG') throw new Error('Phòng đã đóng (mở tới 23:59 ngày hẹn).');
  if (phDaNop_(pid, st.id, true)) throw new Error('Em đã nộp đề chung này rồi. Mỗi bạn làm một lượt.');
  var qids = hdArr_(p.qids);
  if (!qids.length) throw new Error('Đề chung không có câu.');
  return practiceIssue_(st, 'PHONG', qids, null, Math.max(5, num_(p.phut) || 10), str_(p.tieuDe) || 'Đề chung của nhóm', [], null, { ph: pid });
}

/** So sánh từng câu sau đề chung: em đúng/sai, mấy bạn đúng — không tên, không điểm của bạn. */
function apiPhongSoSanh_(req) {
  var st = phCan_(requireStudent_(req));
  var now = Date.now(), pid = str_(req.id);
  var o = phLay_(pid, st, false), p = o.p, ctx = o.ctx, gid = str_(p.nhom);
  var rows = phBaiNop_(pid), mine = rows.filter(function (r) { return str_(r.studentId) === st.id; })[0];
  if (!mine) throw new Error('Em nộp đề chung rồi mới xem được so sánh.');
  var nop = phSoNop_(rows), dung = {}, ct = parseJson_(mine.chiTiet, []);
  rows.forEach(function (r) {
    parseJson_(r.chiTiet, []).forEach(function (d) { if (!dung[d.q]) dung[d.q] = 0; if (num_(d.sc) >= num_(d.m) - 1e-9) dung[d.q]++; });
  });
  var map = practiceQuestions_(ct.map(function (d) { return d.q; }).filter(Boolean));
  var c = hdCtxChan_(now);
  return {
    id: pid, tieuDe: str_(p.tieuDe), n: (ctx.mem[gid] || []).length, soNop: nop.length, rid: str_(mine.id), diem: num_(mine.diem),
    daThuong: hdArr_(p.thuong).indexOf(st.id) >= 0, duThuong: phDuThuong_(phSoNop_(phHopLe_(p, rows, true)).length, (ctx.mem[gid] || []).length), xp: XP_LUAT.PHONG,
    ds: ct.map(function (d) {
      var q = map[d.q], em = num_(d.sc) >= num_(d.m) - 1e-9, key = str_(d.k || d.q);
      var chan = hdLyDoChan_({ ex: '', q: d.q, k: d.k || '' }, c);
      return { stt: d.s, phan: PART_NAME_[d.l] || '', dau: q ? hdDau_(q.noiDung) : 'Câu đã bị gỡ.', em: em, dung: dung[d.q] || 0, key: key, hoiDuoc: !em && !chan && hdOn_() };
    })
  };
}

/* ---------- giáo viên ---------- */
function hdGvTom_(q, reps, ctx, now) {
  var ref = parseJson_(q.ref, {}) || {}, tt = hdTrangThai_(q, now);
  var giang = (reps || []).filter(function (r) { return str_(r.tu) !== str_(q.tu); });
  var canXem = [q].concat(reps || []).some(function (r) { return str_(r.an) === HD_AN.CHO_THAY; });
  var tuoi = now - timeOf_(q.luc);
  var g = ctx.byId[str_(q.nhom)];
  return {
    id: str_(q.id), nhom: g ? { ten: str_(g.ten), lop: str_(g.lop) } : { ten: '(nhóm đã giải tán)', lop: '' }, cau: hdNhan_(ref), dau: hdDau_(q.noiDung, 90),
    tu: hdTen_(ctx, str_(q.tu)), soGiang: giang.length, trangThai: tt, canXem: canXem, an: str_(q.an),
    chuaGiang: tt === 'MO' && !giang.length && tuoi > HD_CHUA_GIANG_GIO * 3600000, gio: Math.floor(tuoi / 3600000),
    chuaHieu: tt === 'MO' && !!hdChLuc_(q), luc: hdGio_(timeOf_(q.luc)), _t: timeOf_(q.luc)
  };
}
function hdGvDs_(now) {
  var ctx = nhomCtx_(false), qs = [], rep = {};
  hdRows_().forEach(function (r) {
    if (str_(r.an) === HD_AN.XOA) return;
    if (!str_(r.cha)) qs.push(r); else (rep[str_(r.cha)] = rep[str_(r.cha)] || []).push(r);
  });
  return qs.map(function (q) { return hdGvTom_(q, rep[str_(q.id)], ctx, now); });
}
function hdDemGv_(now) {
  try {
    var ds = hdGvDs_(now);
    return { canXem: ds.filter(function (x) { return x.canXem; }).length, chuaGiang: ds.filter(function (x) { return x.chuaGiang; }).length, tong: ds.length };
  } catch (e) { return null; }
}
function apiAdminHoiDapList_(req) {
  requireTeacher_(req);
  var now = Date.now(), loc = str_(req.loc) || 'can_xem', lop = str_(req.lop);
  var ds = hdGvDs_(now).filter(function (x) { return !lop || x.nhom.lop === lop; });
  var dem = { can_xem: ds.filter(function (x) { return x.canXem; }).length, chua_giang: ds.filter(function (x) { return x.chuaGiang; }).length, tat_ca: ds.length };
  var chon = ds.filter(function (x) { return loc === 'can_xem' ? x.canXem : loc === 'chua_giang' ? x.chuaGiang : true; })
    .sort(function (a, b) { return b._t - a._t; }).slice(0, HD_GV_MAX).map(function (x) { delete x._t; return x; });
  var lops = {};
  readTable_('Nhom').forEach(function (g) { if (str_(g.lop)) lops[str_(g.lop)] = 1; });
  return { loc: loc, dem: dem, ds: chon, lop: Object.keys(lops).sort(sortVi_), bat: { hoiDap: hdOn_(), phong: phOn_() } };
}
function apiAdminHoiDapXem_(req) {
  requireTeacher_(req);
  return hdView_(str_(req.id), 'GV', Date.now(), true);
}
function apiAdminHoiDapGiang_(req) {
  requireTeacher_(req);
  var now = Date.now(), noiDung = hdChuan_(req.noiDung);
  if (hdDai_(noiDung) > HD_GIANG_MAX) throw new Error('Lời giảng tối đa ' + HD_GIANG_MAX + ' ký tự.');
  if (!noiDung.trim() && !hdCoAnh_(req.anh)) throw new Error('Thầy viết lời giảng hoặc thêm ảnh.');
  hdThemGiang_(str_(req.id), 'GV', null, noiDung, req.anh, now);
  return hdView_(str_(req.id), 'GV', now, true);
}
/** an: BO (bỏ ẩn), AN (giữ ẩn), XOA (xóa lời và ảnh; xóa câu hỏi thì cả câu biến mất với học sinh). */
function apiAdminHoiDapAn_(req) {
  requireTeacher_(req);
  var now = Date.now(), id = str_(req.id), an = str_(req.an).toUpperCase(), qid = '', anh = '';
  if (['BO', 'AN', 'XOA'].indexOf(an) < 0) throw new Error('Thao tác không hợp lệ.');
  withLock_(function () {
    var r = hdRows_(true).filter(function (x) { return str_(x.id) === id; })[0];
    if (!r) throw new Error('Lời này không còn.');
    qid = str_(r.cha) || id;
    var sua = { an: an === 'BO' ? '' : an === 'AN' ? HD_AN.THAY_AN : HD_AN.XOA };
    if (an === 'XOA') { anh = [str_(r.anh)]; sua.noiDung = ''; sua.anh = ''; }
    updateRow_('HoiDap', r._row, sua, 'id', id);
    if (an === 'XOA' && !str_(r.cha)) { // G-4: xóa câu hỏi → xóa luôn các lời giảng và ảnh của chúng
      hdRows_(true).filter(function (x) { return str_(x.cha) === id && str_(x.an) !== HD_AN.XOA; }).forEach(function (x) {
        anh.push(str_(x.anh));
        updateRow_('HoiDap', x._row, { an: HD_AN.XOA, noiDung: '', anh: '' }, 'id', str_(x.id));
      });
    }
  });
  (Array.isArray(anh) ? anh : [anh]).forEach(hdXoaAnh_);
  if (an === 'XOA' && qid === id) return { xoa: true };
  return hdView_(qid, 'GV', now, true);
}

/* =====================================================================
 *  THƯỞNG ĐIỂM THI CAO (Pha 17, docs/spec/pha-17-thuong-diem-cao.md)
 *  Chỉ lượt đầu của đề Kiểm tra từ 20 câu, bài nghiêm túc, rời trang < 3 lần, nộp trước lúc bảng Kiểm tra mở.
 *  Đỉnh: từ DINH_DIEM điểm hoặc top DINH_TOP của lớp (lớp từ 10 bài) → vinh danh lớp 7 ngày + khung vàng.
 *    Xét một lần mỗi đề, sau lúc bảng mở (lần đầu có người mở trang chủ / bảng xếp hạng / kết quả của thầy).
 *  Bứt phá: lượt đầu ≥ điểm tốt nhất cũ (lượt đầu các đề Kiểm tra từ 20 câu trước đó) + BUT_PHA_DIEM
 *    → ngay lúc nộp: +1 thẻ giữ lửa (tối đa 3) + mở nền tên kế tiếp. Không vinh danh, không XP.
 *  Khung vàng tính từ các dòng DINH còn hạn của ThuongDiem (không lưu ở ThanhTich) → thầy bỏ thưởng là mất ngay.
 * ===================================================================== */
var TD_SO_CAU = 20;          // Q1: đề Kiểm tra từ 20 câu
var TD_LOP_MIN = 10;         // Q3: lớp từ 10 bài hợp lệ mới xét top
var TD_ROI_TRANG = 3;        // Q9: rời trang từ 3 lần thì không thưởng
var TD_NGAY = 7;             // Q5: vinh danh + khung vàng 7 ngày
var TD_THE_TOI_DA = CHUOI_THE_TOI_DA + 1; // Q7: thẻ thưởng được vượt mức thường, tối đa 3
var TD_NEN = ['binhMinh', 'daiDuong', 'rungThong', 'hoangHon', 'cucQuang', 'dungNham', 'thienHa', 'cauVong']; // Q6: mở lần lượt

function tdOn_() {
  if ('__tdOn' in MEMO_) return MEMO_.__tdOn; // soát G-12: gọi cho từng người trên bảng
  var v = str_(getSetting_('CHO_THUONG_DIEM_CAO'));
  MEMO_.__tdOn = thanhTichOn_() && (v === '' || yes_(v));
  return MEMO_.__tdOn;
}
function tdSo_(k, md, lo, hi) {
  var v = str_(getSetting_(k)).replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(v)) return md;
  var n = +v;
  return n < lo || n > hi ? md : n;
}
function tdDinhDiem_() { return tdSo_('DINH_DIEM', 8.5, 5, 10); } // soát G-11: từ 5 điểm
function tdDinhTop_() { return Math.round(tdSo_('DINH_TOP', 3, 0, 20)); } // 0 = không xét top
function tdButPhaDiem_() { return tdSo_('BUT_PHA_DIEM', 1, 0.25, 10); }
/** Mốc bắt đầu xét Đỉnh (ms): đề có bảng mở trước lúc dán 1.18.0 không xét lại. Ghi lần đầu được gọi (setup gọi luôn). */
function tdMoc_() {
  if (MEMO_.__tdMoc) return MEMO_.__tdMoc;
  var p = PropertiesService.getScriptProperties();
  var v = +(p.getProperty('THUONG_TU') || 0);
  if (!v) { v = Date.now(); p.setProperty('THUONG_TU', String(v)); }
  MEMO_.__tdMoc = v;
  return v;
}

/** Lúc bảng xếp hạng đề Kiểm tra mở (ms): giờ đóng (hoặc lúc thầy bấm Đóng nếu sớm hơn) + thời gian làm bài + 2 phút. 0 = chưa có mốc. */
function ktMoBang_(e) {
  if (!e || loaiDe_(e) !== 'KIEM_TRA') return 0;
  var tDong = parseDate_(e.ketThuc);
  var tThay = e.trangThai === 'DONG' ? parseDate_(e.dongLuc) : null; // thầy bấm Đóng đề sớm (chốt 16/12)
  if (tThay && (!tDong || tThay.getTime() < tDong.getTime())) tDong = tThay;
  return tDong ? tDong.getTime() + (Math.max(0, num_(e.thoiGian)) + 2) * 60000 : 0;
}

/** Một bài (hàng KetQua hoặc bài vừa nộp) có được xét thưởng không. '' = được; khác = lý do. */
function tdHopLe_(r, e, moBang, dur) {
  if (num_(r.tongCau) < TD_SO_CAU) return 'IT_CAU_DE';
  if (r.roiTrang !== '' && r.roiTrang != null && num_(r.roiTrang) >= TD_ROI_TRANG) return 'ROI_TRANG';
  if (moBang) { var nl = timeOf_(r.nopLuc); if (nl && nl > moBang) return 'NOP_MUON'; }
  if (dur == null) dur = tdDur_(e, r); // soát G-1: thời gian thật của lượt (như startExam), không phải thời gian đầy đủ của đề
  if (num_(r.thoiGianGiay) > dur + GRACE_SECONDS) return 'QUA_GIO'; // soát G-2: nộp quá giờ làm bài
  var ct = parseJson_(r.chiTiet, null);
  if (Array.isArray(ct)) {
    var items = ct.map(function (d) {
      var a = d.a, co = a != null && a !== '' && !(typeof a === 'object' && !Object.keys(a).length);
      if (d.l === 'DS') co = /[DS]/.test(String(a == null ? '' : a)); // soát G-1b: câu Đúng/Sai bỏ trống lưu "____"
      return { answered: co, correct: num_(d.c) === 1 };
    });
    var ly = xpSerious_(items, num_(r.thoiGianGiay), dur);
    if (ly) return ly;
  }
  return '';
}
/** Thời gian làm bài của một lượt (giây), giống startExam: thời gian của đề (trống = 45 phút), rút ngắn khi sát giờ đóng. */
function tdDur_(e, r) {
  var dur = Math.max(1, num_(e.thoiGian) || 45) * 60;
  var end = parseDate_(e.ketThuc), bd = timeOf_(r && r.batDauLuc);
  if (end && bd) dur = Math.min(dur, Math.max(60, Math.floor((end.getTime() - bd) / 1000)));
  return dur;
}

function tdRows_(fresh) { return readTable_('ThuongDiem', fresh ? { fresh: true } : null); }
function tdId_(now) { return 'TD' + now.toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(); }
function tdNenParse_(v) {
  var o = parseJson_(v, null);
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  var mo = Array.isArray(o.mo) ? TD_NEN.filter(function (k) { return o.mo.indexOf(k) >= 0; }) : [];
  return { mo: mo, chon: mo.indexOf(str_(o.chon)) >= 0 ? str_(o.chon) : '', an: !!o.an };
}
/** Các em đang có khung vàng (dòng DINH còn hạn, thầy chưa bỏ). Đệm trong một lượt gọi. */
function tdVang_(now) {
  if (MEMO_.__tdVang) return MEMO_.__tdVang;
  var m = {};
  if (tdOn_()) {
    now = now || Date.now();
    try { tdXetCho_(now); } catch (eX) { /* bỏ qua: lần sau xét */ } // đề vừa tới lúc bảng mở thì xét trước khi vẽ khung
    tdRows_().forEach(function (r) {
      if (r.muc === 'DINH' && str_(r.trangThai) !== 'BO' && timeOf_(r.het) > now) m[str_(r.studentId)] = 1;
    });
  }
  MEMO_.__tdVang = m;
  return m;
}
/** Gắn khung vàng + nền tên cho một người có ảnh nhân vật (nhóm, bảng Thi đua / XP tuần, hỏi đáp).
 *  khongVang: bảng dùng biệt danh — không gắn khung vàng cho bạn khác (thầy chốt 22/12: tránh đoán biệt danh qua Vinh danh). */
function tdGan_(o, sid, nenTen, khongVang) {
  if (!o || !tdOn_()) return o;
  if (tdVang_()[sid] && !(khongVang && !o.laToi)) o.vang = true;
  var n = typeof nenTen === 'string' ? nenTen : tdNenParse_(nenTen && nenTen.nenTen).chon;
  if (n) o.nen = n;
  return o;
}

/** Lúc nộp đề (ngoài khóa): xét bài này. null = không liên quan (tắt / không phải Kiểm tra từ 20 câu). */
function tdLucNop_(st, e, result, prev, dur) {
  if (!tdOn_() || loaiDe_(e) !== 'KIEM_TRA' || num_(result.tongCau) < TD_SO_CAU) return null;
  if (prev.some(function (r) { return r.examId === e.id; })) return { luot2: true };
  var moBang = ktMoBang_(e);
  var ly = tdHopLe_(result, e, moBang, dur);
  if (ly) return { khong: ly };
  var best = tdTot_(prev);
  var diem = num_(result.diem);
  var o = { examId: e.id, rid: result.id, lop: str_(st.lop), diem: diem, tu: best };
  if (best == null) o.moc = true;
  else if (diem >= best + tdButPhaDiem_() - 1e-9) o.butPha = true;
  if (diem >= tdDinhDiem_() - 1e-9) o.dinhCho = moBang ? new Date(moBang).toISOString() : '';
  return o;
}
/** Điểm tốt nhất cũ: lượt đầu các đề Kiểm tra từ 20 câu (prev = KetQua của em, theo thứ tự nộp). null = chưa có (bài tới là mốc). */
function tdTot_(prev) {
  var de = {};
  readTable_('DeThi').forEach(function (x) { de[x.id] = x; });
  var thay = {}, best = null;
  prev.forEach(function (r) {
    if (thay[r.examId]) return;
    thay[r.examId] = 1; // lượt đầu của mỗi đề
    var x = de[r.examId];
    if (!x || loaiDe_(x) !== 'KIEM_TRA' || num_(r.tongCau) < TD_SO_CAU) return;
    if (best == null || num_(r.diem) > best) best = num_(r.diem);
  });
  return best;
}
/** Trong khóa của xpAward_: ghi Bứt phá (+1 thẻ, mở nền, dòng ThuongDiem). */
function tdButPhaGhi_(st, s, row, td, now) {
  // soát G-6: hai lượt cùng một đề nộp cùng lúc (hai tab) — chỉ một lần Bứt phá
  if (tdRows_(true).some(function (r) { return r.muc === 'BUT_PHA' && str_(r.examId) === td.examId && str_(r.studentId) === st.id; })) return null;
  var c = s.ch || (s.ch = chuoiParse_(null));
  chuoiPhat_(c, now);
  var them = c.the < TD_THE_TOI_DA;
  var n = tdNenParse_(row && row.nenTen);
  var moi = TD_NEN.filter(function (k) { return n.mo.indexOf(k) < 0; })[0] || '';
  // soát G-7: ghi dòng thưởng trước, lỗi thì chưa cộng gì; soát G-8: điểm cũ ghi dạng số
  appendRows_('ThuongDiem', [{
    id: tdId_(now), luc: fmtDateTime_(new Date(now)), examId: td.examId, studentId: st.id, ketQuaId: td.rid, muc: 'BUT_PHA',
    lyDo: td.tu, diem: td.diem, hang: '', soLop: '', lop: td.lop, het: '', trangThai: '',
    ghiChu: (them ? '+1 thẻ giữ lửa' : 'túi thẻ đầy') + (moi ? ', nền ' + moi : '')
  }]);
  if (them) c.the += 1;
  if (moi) n.mo.push(moi);
  s.td = n; s.tdDoi = true;
  return { the: them ? 1 : 0, day: !them, theCon: c.the, nen: moi };
}
/** Phần "thưởng điểm cao" ở trang kết quả. */
function tdThuongView_(td, res) {
  if (!td) return null;
  if (td.luot2) return { luot2: true };
  if (td.khong) return { khong: td.khong };
  var v = {};
  if (td.moc) { v.moc = td.diem; v.buoc = tdButPhaDiem_(); }
  if (td.butPha && res) v.butPha = { tu: td.tu, len: td.diem, the: res.the, day: res.day, theCon: res.theCon, nen: res.nen };
  if (td.dinhCho != null) v.dinhCho = { luc: td.dinhCho, nguong: tdDinhDiem_() };
  return Object.keys(v).length ? v : null;
}

/** Xét Đỉnh các đề Kiểm tra có bảng vừa mở (trong 7 ngày, sau mốc dán bản 1.18.0) mà chưa xét. */
function tdXetCho_(now) {
  if (!tdOn_() || MEMO_.__khoa) return; // soát G-4: đang trong withLock_ (vd. thao tác Nhóm) thì không lồng khóa; lượt gọi sau xét

  var tu = tdMoc_(), xet = {};
  tdRows_().forEach(function (r) { if (r.muc === 'XET') (xet[str_(r.examId)] = xet[str_(r.examId)] || []).push(r); });
  readTable_('DeThi').forEach(function (e) {
    if (e.trangThai === 'NHAP') return;
    var mb = ktMoBang_(e);
    if (!mb || mb > now || mb < tu || mb < now - TD_NGAY * 86400000) return;
    if (tdDaXet_(xet[e.id] || [], mb)) return;
    try { tdXetDe_(e, mb, now); } catch (eX) { try { console.error('tdXetDe_: ' + (eX && eX.message || eX)); } catch (x) { /* bỏ qua */ } }
  });
}
/** Đề đã xét Đỉnh ở đúng mốc bảng mở này chưa (dòng XET ghi hết = mốc + 7 ngày). Thầy gia hạn đề thì mốc đổi → xét thêm. */
function tdDaXet_(xet, mb) {
  return xet.some(function (r) { return Math.abs(timeOf_(r.het) - (mb + TD_NGAY * 86400000)) < 120000; });
}
/** Lượt đầu của từng em ở một đề (theo thứ tự nộp). */
function tdLuotDau_(examId, fresh) {
  var first = {}, order = [];
  readTable_('KetQua', fresh ? { fresh: true } : null).forEach(function (r) {
    if (r.examId !== examId || first[r.studentId]) return;
    first[r.studentId] = r; order.push(r.studentId);
  });
  return order.map(function (sid) { return first[sid]; });
}
/** Xét Đỉnh một đề (một lần, trong khóa). */
function tdXetDe_(e, mb, now) {
  withLock_(function () {
    var cu = tdRows_(true).filter(function (r) { return str_(r.examId) === e.id; });
    if (tdDaXet_(cu.filter(function (r) { return r.muc === 'XET'; }), mb)) return;
    var daDinh = {}; // kiểm thử K-2: thầy gia hạn / mở lại đề sau lần xét trước → xét thêm, không xét lại em đã có dòng Đỉnh
    cu.forEach(function (r) { if (r.muc === 'DINH') daDinh[str_(r.studentId)] = 1; });
    var hs = {};
    readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
    var ok = tdLuotDau_(e.id, true).filter(function (r) { var h = hs[r.studentId]; return h && h.trangThai !== 'KHOA' && !tdHopLe_(r, e, mb); });
    var dd = tdDinhDiem_(), top = tdDinhTop_(), dat = {}, thu = [];
    ok.forEach(function (r) { if (num_(r.diem) >= dd - 1e-9) { dat[r.studentId] = { r: r, diem: true }; thu.push(r.studentId); } });
    var lop = {};
    ok.forEach(function (r) { (lop[str_(r.lop)] = lop[str_(r.lop)] || []).push(r); });
    if (top > 0) Object.keys(lop).forEach(function (l) {
      var ds = lop[l];
      if (ds.length < TD_LOP_MIN) return;
      var rows = ds.map(function (r) { return { r: r, diem: num_(r.diem), t: num_(r.thoiGianGiay) }; })
        .sort(function (a, b) { return (b.diem - a.diem) || (a.t - b.t); });
      xhHang_(rows, function (x) { return x.diem + '|' + x.t; });
      rows.forEach(function (x) {
        if (x.hang > top) return;
        var sid = x.r.studentId;
        if (!dat[sid]) { dat[sid] = { r: x.r }; thu.push(sid); }
        dat[sid].hang = x.hang; dat[sid].soLop = ds.length;
      });
    });
    var het = fmtDateTime_(new Date(mb + TD_NGAY * 86400000)), luc = fmtDateTime_(new Date(now));
    thu = thu.filter(function (sid) { return !daDinh[sid]; });
    var out = thu.map(function (sid, i) {
      var d = dat[sid];
      return {
        id: tdId_(now + i), luc: luc, examId: e.id, studentId: sid, ketQuaId: d.r.id, muc: 'DINH',
        lyDo: (d.diem ? 'DIEM' : '') + (d.hang ? (d.diem ? '+' : '') + 'TOP' : ''), diem: num_(d.r.diem),
        hang: d.hang || '', soLop: d.soLop || '', lop: str_(d.r.lop), het: het, trangThai: '', ghiChu: ''
      };
    });
    out.push({ id: tdId_(now + thu.length), luc: luc, examId: e.id, studentId: '', ketQuaId: '', muc: 'XET', lyDo: '', diem: '', hang: '', soLop: '',
      lop: '', het: het, trangThai: '', ghiChu: ok.length + ' bài hợp lệ, ' + thu.length + ' Đỉnh' });
    appendRows_('ThuongDiem', out);
    delete MEMO_.__tdVang;
  });
}

/** Trang chủ: vinh danh lớp em + thông tin riêng (khung vàng, nền tên, chúc mừng). */
function tdTrangChu_(st, now) {
  if (!tdOn_()) return null;
  try { tdXetCho_(now); } catch (eX) { try { console.error('tdXetCho_: ' + (eX && eX.message || eX)); } catch (x) { /* bỏ qua */ } }
  var all = tdRows_();
  var con = all.filter(function (r) { return r.muc === 'DINH' && str_(r.trangThai) !== 'BO' && timeOf_(r.het) > now; });
  var row = xpRowOf_(st.id);
  var n = tdNenParse_(row && row.nenTen);
  var cua = all.filter(function (r) { return r.studentId === st.id && str_(r.trangThai) !== 'BO'; });
  var out = {
    vang: con.some(function (r) { return r.studentId === st.id; }),
    nen: n.chon, nenMo: n.mo, nenDs: TD_NEN.slice(), an: n.an,
    dinhLan: cua.filter(function (r) { return r.muc === 'DINH'; }).length,
    butPhaLan: cua.filter(function (r) { return r.muc === 'BUT_PHA'; }).length,
    tot: tdTot_(readTable_('KetQua').filter(function (r) { return r.studentId === st.id; })), // khách hàng Pha 17: báo mốc trước khi làm
    theToiDa: TD_THE_TOI_DA, bay: new Date(now).toISOString(), moc: tdDinhDiem_(), top: tdDinhTop_(), buoc: tdButPhaDiem_(), de: [], moi: []
  };
  var bxh = yes_(getSetting_('HIEN_BANG_XEP_HANG')); // soát G-3: thầy tắt bảng xếp hạng → không hiện bạn khác
  if (!bxh) out.anBang = true;
  var lopRows = con.filter(function (r) { return r.studentId === st.id || (bxh && str_(r.lop) === str_(st.lop)); });
  if (!lopRows.length) return out;
  var hs = {}, de = {};
  readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
  readTable_('DeThi').forEach(function (x) { de[x.id] = x; });
  var nv = xhNv_() || {}, anTen = yes_(getSetting_('BXH_AN_TEN')), by = {}, ds = [];
  lopRows.forEach(function (r) {
    var sid = str_(r.studentId), toi = sid === st.id, m = nv[sid] || {};
    if (!toi && (m.an || str_(r.lop) !== str_(st.lop))) return; // Q4: em tự ẩn tên
    var h = hs[sid];
    if (!h || (!toi && h.trangThai === 'KHOA')) return;
    var g = by[r.examId];
    if (!g) { g = by[r.examId] = { examId: r.examId, tieuDe: de[r.examId] ? de[r.examId].tieuDe : 'Đề Kiểm tra', het: new Date(timeOf_(r.het)).toISOString(), ds: [] }; ds.push(g); }
    g.ds.push({ ten: anTen && !toi ? shortName_(h.hoTen) : h.hoTen, toi: toi, nhanVat: m.nhanVat || '', cap: m.cap || 1,
      lyDo: str_(r.lyDo), diem: num_(r.diem), hang: num_(r.hang) || null, soLop: num_(r.soLop) || null });
    if (toi) out.moi.push({ id: r.id, examId: r.examId, tieuDe: g.tieuDe, lyDo: str_(r.lyDo), diem: num_(r.diem), hang: num_(r.hang) || null, soLop: num_(r.soLop) || null, het: g.het });
  });
  ds.forEach(function (g) {
    g.ds.sort(function (a, b) { return ((a.hang || 99) - (b.hang || 99)) || (b.diem - a.diem) || String(a.ten).localeCompare(String(b.ten)); });
  });
  out.de = bxh ? ds.sort(function (a, b) { return a.het < b.het ? 1 : a.het > b.het ? -1 : 0; }) : [];
  return out;
}

/** Học sinh chọn nền tên (đã mở) hoặc bỏ nền (''). */
function apiNenTenChon_(req) {
  var st = requireStudent_(req);
  if (!tdOn_()) throw new Error('Giáo viên đang tắt thưởng điểm cao.');
  var nen = str_(req.nen);
  return withLock_(function () {
    var row = xpRowOf_(st.id, true), n = tdNenParse_(row && row.nenTen);
    if (nen && n.mo.indexOf(nen) < 0) throw new Error('Em chưa mở nền này. Bứt phá ở đề Kiểm tra để mở thêm nền.');
    n.chon = nen;
    tdLuuCaNhan_(st.id, row, n);
    return { nen: n.chon };
  });
}
/** Học sinh ẩn / hiện tên mình ở thẻ Vinh danh (vẫn giữ khung vàng). */
function apiVinhDanhAn_(req) {
  var st = requireStudent_(req);
  if (!tdOn_()) throw new Error('Giáo viên đang tắt thưởng điểm cao.');
  return withLock_(function () {
    var row = xpRowOf_(st.id, true), n = tdNenParse_(row && row.nenTen);
    n.an = !!req.an;
    tdLuuCaNhan_(st.id, row, n);
    return { an: n.an };
  });
}
function tdLuuCaNhan_(sid, row, n) {
  var v = JSON.stringify(n.an ? { mo: n.mo, chon: n.chon, an: 1 } : { mo: n.mo, chon: n.chon });
  if (row) updateRow_('ThanhTich', row._row, { nenTen: v }, 'studentId', sid);
  else appendRows_('ThanhTich', [{ studentId: sid, nenTen: v }]);
  try { var cx = scriptCache_(); if (cx) cx.remove('xhnv'); } catch (e) { /* bỏ qua */ } // bảng xếp hạng thấy nền mới ngay
}

/** Giáo viên: thưởng điểm cao của một đề Kiểm tra (xét Đỉnh nếu đã tới giờ). */
function apiAdminThuongDe_(req) {
  requireTeacher_(req);
  var e = findExam_(str_(req.examId));
  if (!e) throw new Error('Không tìm thấy đề.');
  var now = Date.now(), mb = ktMoBang_(e), tu = tdMoc_();
  var out = { bat: tdOn_(), loaiDe: loaiDe_(e), moBang: mb ? new Date(mb).toISOString() : '', truocMoc: !!(mb && mb < tu), daXet: false,
    dinh: [], butPha: [], khongXet: [], soBai: 0, mocDiem: tdDinhDiem_(), top: tdDinhTop_(), butPhaDiem: tdButPhaDiem_() };
  if (loaiDe_(e) !== 'KIEM_TRA') return out;
  var soCau = examQuestions_(e.id).length;
  out.soCau = soCau;
  if (out.bat && mb && mb <= now && mb >= tu && !tdDaXet_(tdRows_().filter(function (r) { return r.muc === 'XET' && str_(r.examId) === e.id; }), mb)) tdXetDe_(e, mb, now);
  var hs = {};
  readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
  var ten = function (sid, r) { var h = hs[sid]; return h ? h.hoTen : str_(r && r.hoTen) || 'Học sinh cũ'; };
  var dau = tdLuotDau_(e.id);
  out.soBai = dau.length;
  var kq = {};
  dau.forEach(function (r) { kq[r.id] = r; });
  tdRows_().forEach(function (r) {
    if (str_(r.examId) !== e.id) return;
    if (r.muc === 'XET') { out.daXet = true; return; }
    var o = { id: r.id, hoTen: ten(str_(r.studentId), kq[r.ketQuaId]), lop: str_(r.lop), diem: num_(r.diem), lyDo: str_(r.lyDo), bo: str_(r.trangThai) === 'BO', ghiChu: str_(r.ghiChu) };
    if (r.muc === 'DINH') { o.hang = num_(r.hang) || null; o.soLop = num_(r.soLop) || null; out.dinh.push(o); }
    else if (r.muc === 'BUT_PHA') { o.tu = num_(r.lyDo); out.butPha.push(o); }
  });
  out.dinh.sort(function (a, b) { return ((a.hang || 99) - (b.hang || 99)) || (b.diem - a.diem); });
  if (soCau >= TD_SO_CAU) {
    dau.forEach(function (r) {
      var ly = tdHopLe_(r, e, mb);
      if (ly && ly !== 'IT_CAU_DE') out.khongXet.push({ hoTen: ten(r.studentId, r), lop: str_(r.lop), diem: num_(r.diem), lyDo: ly, roiTrang: r.roiTrang === '' ? null : num_(r.roiTrang), thoiGianLam: r.thoiGianLam });
    });
    out.khongXet.sort(function (a, b) { return b.diem - a.diem; });
    out.khongXet = out.khongXet.slice(0, 30);
  }
  return out;
}
/** Giáo viên bỏ / trả lại thưởng một dòng (Q9). Bỏ Đỉnh: rời vinh danh, mất khung vàng của đề đó. Bỏ Bứt phá: chỉ ghi lại. */
function apiAdminThuongBo_(req) {
  requireTeacher_(req);
  var id = str_(req.id);
  return withLock_(function () {
    var r = tdRows_(true).filter(function (x) { return str_(x.id) === id && (x.muc === 'DINH' || x.muc === 'BUT_PHA'); })[0];
    if (!r) throw new Error('Không tìm thấy dòng thưởng.');
    var bo = req.bo !== false;
    updateRow_('ThuongDiem', r._row, { trangThai: bo ? 'BO' : '' }, 'id', id);
    delete MEMO_.__tdVang;
    return { id: id, bo: bo };
  });
}
/** Tổng quan của thầy: 7 ngày qua có bao nhiêu Đỉnh / Bứt phá. */
function tdTongQuan_(now) {
  if (!tdOn_()) return null;
  try { tdXetCho_(now); } catch (eX) { /* bỏ qua */ }
  var tu = now - 7 * 86400000, hs = {};
  var rs = tdRows_().filter(function (r) { return (r.muc === 'DINH' || r.muc === 'BUT_PHA') && str_(r.trangThai) !== 'BO' && timeOf_(r.luc) >= tu; });
  if (!rs.length) return { dinh: 0, butPha: 0, moi: [] };
  readTable_('HocSinh').forEach(function (x) { hs[x.id] = x; });
  var bp = rs.filter(function (r) { return r.muc === 'BUT_PHA'; });
  return {
    dinh: rs.length - bp.length, butPha: bp.length,
    moi: bp.slice(-5).reverse().map(function (r) { var h = hs[str_(r.studentId)]; return { hoTen: h ? h.hoTen : '', lop: str_(r.lop), tu: num_(r.lyDo), diem: num_(r.diem), examId: str_(r.examId) }; })
  };
}

/* =====================================================================
 *  PHA 18 — CHẾ ĐỘ NƯỚC RÚT TRƯỚC KỲ THI (docs/spec/pha-18-nuoc-rut.md, thầy duyệt 22/12/2026)
 *  Thầy khai kỳ thi (trang KyThi). Còn ≤ số ngày nước rút tới kỳ thi của lớp: thẻ Nhiệm vụ thành thẻ Nước rút
 *  (đếm ngược, bài ôn hôm nay theo chương yếu, nhiệm vụ tăng cường +25), đề thi thử hằng tuần cả khối cùng đề
 *  (máy ghép 18/4/6 từ kho luyện tập; bài làm ở KetQuaLuyenTap, Kiểu THI_THU), huy hiệu bộ Về đích.
 *  Trạng thái của em ở cột ThanhTich.nuocRut (JSON). Không xếp hạng, không vào bảng điểm.
 * ===================================================================== */
var NR_OFF = 'Chế độ nước rút đang tắt.';
var NR_CHUA_TINH = 'Chưa tính (làm chưa đủ)'; // thầy chốt 22/12: thi thử dưới 1/2 số câu hoặc 1/3 thời gian không phải lượt đầu, em làm lại được
var NR_CAU_MIN = 10;                     // Q3: chương làm chưa đủ 10 câu tính là đỏ (chưa đủ dữ liệu)
var NR_DO = 50, NR_XANH = 70;            // Q3: đỏ dưới 50%, vàng 50–69%, xanh từ 70%
var NR_CUOI = 7;                         // 7 ngày cuối: không học bài mới
var NR_TT_MIN_NGAY = 3;                  // còn dưới 3 ngày: không ghép đề thi thử mới
var NR_TT_CAU = { TN: 18, DS: 4, TL: 6 }; // cấu trúc đề tốt nghiệp
var NR_TAN = { xam: 2, do: 2, vang: 1, xanh: 0.5 }; // số lần ôn mỗi tuần theo màu chương
var NR_LICH_GIU = 21, NR_SNAP_GIU = 8;   // ngày giữ lộ trình đã giao / ảnh tỉ lệ chương (▲▼ so 7 ngày trước)
var NR_SO_NGAY_MIN = 3, NR_SO_NGAY_MAX = 120;
var XP_NV_DU_NR = 25;                    // Q7: xong hết nhiệm vụ nước rút
var NR_MAU_THU = { xam: 0, do: 0, vang: 1, xanh: 2 };

function nrOn_() {
  if (!thanhTichOn_()) return false;
  var v = str_(getSetting_('CHO_NUOC_RUT'));
  return v === '' || yes_(v);
}
function nrSoNgayMacDinh_() {
  var n = Math.floor(num_(getSetting_('NUOC_RUT_SO_NGAY')));
  return n >= NR_SO_NGAY_MIN && n <= NR_SO_NGAY_MAX ? n : 30;
}
function nrPhut_() {
  var n = Math.floor(num_(getSetting_('THI_THU_SO_PHUT')));
  return n >= 10 && n <= PRACTICE_MAX_MIN ? n : 50;
}
/** yyyy-MM-dd → dd/MM/yyyy */
function nrNgayVn_(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }

/** Các kỳ thi (trang KyThi), bỏ dòng thiếu mã / ngày. */
function nrKyDs_(fresh) {
  return readTable_('KyThi', fresh ? { fresh: true } : null).map(function (r) {
    var sn = Math.floor(num_(r.soNgay));
    return { id: str_(r.id), ten: str_(r.ten), ngay: chuoiNgay_(r.ngay), lop: str_(r.lop),
      soNgay: sn >= NR_SO_NGAY_MIN && sn <= NR_SO_NGAY_MAX ? sn : 0, taoLuc: str_(r.taoLuc), bat: !str_(r.bat) || yes_(r.bat), _row: r._row };
  }).filter(function (k) { return k.id && k.ngay; });
}
/** Các mục của ô "Lớp / khối": "12" = cả khối 12; "12A1" = một lớp. Gõ "Khối 12", "lớp 12A1" cũng nhận (soát G-20). */
function nrLopMuc_(v) {
  return str_(v).normalize('NFC').split(/[,;\n]+/).map(function (t) { return t.replace(/\s+/g, '').toUpperCase().replace(/^(KHỐI|KHOI|LỚP|LOP)/, ''); }).filter(String);
}
function nrApLop_(k, lop) {
  var g = studentGrade_(lop), L = str_(lop).replace(/\s+/g, '').toUpperCase();
  return nrLopMuc_(k.lop).some(function (t) { return /^\d+$/.test(t) ? g === +t : t === L; });
}
function nrKhoiCuaKy_(k) {
  var out = [];
  nrLopMuc_(k.lop).forEach(function (t) { var g = /^\d+$/.test(t) ? +t : studentGrade_(t); if (g && out.indexOf(g) < 0) out.push(g); });
  return out.sort(function (a, b) { return a - b; });
}
/**
 * Kỳ thi của lớp hôm nay: kỳ đang bật, áp cho lớp, còn từ -1 (ngày sau ngày thi) tới số ngày nước rút của kỳ.
 * Nhiều kỳ: lấy kỳ gần nhất chưa thi; không có thì kỳ vừa thi hôm qua. → { k, con, soNgay } hoặc null.
 */
function nrKyCua_(lop, today, ds) {
  var best = null;
  (ds || nrKyDs_()).forEach(function (k) {
    if (!k.bat || !nrApLop_(k, lop)) return;
    var con = nvDaysBetween_(today, k.ngay), soNgay = k.soNgay || nrSoNgayMacDinh_();
    if (con < -1 || con > soNgay) return;
    var x = { k: k, con: con, soNgay: soNgay };
    if (!best || (best.con < 0 && con >= 0) || (con >= 0 && con < best.con)) best = x;
  });
  return best;
}
/** Bối cảnh nước rút của em hôm nay, hoặc null (tắt / không có kỳ). */
function nrCtx_(st, now) {
  if (!nrOn_()) return null;
  var today = dayOf_(now);
  var ky = nrKyCua_(st.lop, today);
  if (!ky) return null;
  return { ky: ky.k, con: ky.con, soNgay: ky.soNgay, today: today, khoi: studentGrade_(st.lop), cuoi7: ky.con <= NR_CUOI,
    nghi: !!chuoiNghi_()[today] };
}

/** Chương của kỳ thi: chương của khối trong kho luyện tập (đang bật, không bị chặn), lọc THI_THU_CHUONG nếu thầy đặt. */
function nrChuongDs_(khoi) {
  var key = '__nrCh_' + khoi;
  if (MEMO_[key]) return MEMO_[key];
  var tach = function (v) { return str_(v).split(/[,;\n]+/).map(function (x) { return (hhTenChuong_(x) || x.trim()).toLowerCase(); }).filter(String); };
  var loc = tach(getSetting_('THI_THU_CHUONG'));
  // tên chương có dấu phẩy: các mảnh của tên phải đứng liền nhau trong cài đặt (soát G-6)
  var trongLoc = function (ten) {
    var m = tach(ten);
    return loc.some(function (x, i) { return m.length > 0 && m.every(function (y, j) { return loc[i + j] === y; }); });
  };
  var blocked = blockedBankIds_();
  var by = {}, ds = [];
  poolIndex_().rows.forEach(function (x) {
    if (!x.bat || blocked[x.maKho] || (khoi && x.lop && x.lop !== khoi) || !NR_TT_CAU[x.loai]) return;
    var ten = hhTenChuong_(x.chuong);
    if (!ten) return;
    var c = by[ten];
    if (!c) { c = by[ten] = { ten: ten, goc: x.chuong, bai: {}, dem: { TN: 0, DS: 0, TL: 0 }, so: 0, rows: [] }; ds.push(c); }
    c.so++; c.dem[x.loai]++;
    if (x.bai) c.bai[x.bai] = (c.bai[x.bai] || 0) + 1;
    c.rows.push(x);
  });
  // cài đặt không có chương nào của khối này (VD chỉ ghi chương lớp 12) → khối này không giới hạn (soát G-6)
  if (loc.length) { var chon = ds.filter(function (c) { return trongLoc(c.ten); }); if (chon.length) ds = chon; }
  ds.sort(function (a, b) { return (topicNo_(a.goc) - topicNo_(b.goc)) || sortVi_(a.goc, b.goc); });
  return (MEMO_[key] = ds);
}

/** Màu một chương ('xam' = chưa đủ 10 câu, giao ôn như chương đỏ — thầy chốt 22/12) từ bộ đếm Pha 14 (h.ch[ten]: tỉ lệ điểm 60 câu gần nhất). */
function nrMau_(c) {
  var n = c && Array.isArray(c.g) ? c.g.length : 0;
  var tho = n ? hhTiLeCh_(c, true) : 0;
  return { n: n, pct: n ? hhTiLeCh_(c) : 0, mau: n < NR_CAU_MIN ? 'xam' : tho < NR_DO - 1e-9 ? 'do' : tho < NR_XANH - 1e-9 ? 'vang' : 'xanh', thieu: n < NR_CAU_MIN ? 1 : 0 };
}
function nrBanDo_(h, chs, snap7) {
  var hch = (h && h.ch) || {};
  return chs.map(function (c) {
    var m = nrMau_(hch[c.ten]);
    var o = { ten: c.ten, goc: c.goc, n: m.n, pct: m.pct, mau: m.mau, thieu: m.thieu, xu: 0, coBai: Object.keys(c.bai || {}).length ? 1 : 0 };
    if (snap7 && snap7[c.ten] != null && !m.thieu) o.xu = m.pct - Math.round(num_(snap7[c.ten]));
    return o;
  });
}

/** Cột nuocRut (hỏng / thiếu → rỗng). */
function nrParse_(v) {
  var o = parseJson_(v, null);
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  var obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  var lich = {};
  Object.keys(obj(o.lich)).forEach(function (d) { var x = o.lich[d]; if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(x) && x.length >= 2) lich[d] = [str_(x[0]), str_(x[1])]; });
  var snap = {};
  Object.keys(obj(o.snap)).forEach(function (d) { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) snap[d] = obj(o.snap[d]); });
  var b = obj(o.bai);
  return { k: str_(o.k), bd: chuoiNgay_(o.bd), mau0: obj(o.mau0), snap: snap, lich: lich,
    bai: b.ngay && b.bai ? { ngay: str_(b.ngay), ch: str_(b.ch), goc: str_(b.goc), bai: str_(b.bai), doi: b.doi ? 1 : 0 } : null };
}
/** Ảnh tỉ lệ chương 7 ngày trước (ảnh trong 7–10 ngày; cũ hơn thì không hiện mũi tên — soát G-13). */
function nrSnap7_(nr, today) {
  var d7 = nvAddDays_(today, -7), d10 = nvAddDays_(today, -10), best = null;
  Object.keys(nr.snap).forEach(function (d) { if (d <= d7 && d >= d10 && (!best || d > best)) best = d; });
  return best ? nr.snap[best] : null;
}

/** Câu đỏ/vàng trong Sổ tay theo bài; số câu em đã làm theo bài (trong chương). */
function nrDemBai_(st, chs) {
  var nbDem = {}, lam = {};
  if (notebookOn_()) {
    try { nbCompute_(st).items.forEach(function (x) { if (!x.go && (x.mau === 'do' || x.mau === 'vang') && x.bai) nbDem[x.bai] = (nbDem[x.bai] || 0) + 1; }); } catch (e) { nbDem = {}; }
  }
  var done = practiceDone_(rowsWhere_('KetQuaLuyenTap', 'studentId', st.id));
  chs.forEach(function (c) { c.rows.forEach(function (x) { if (done[x.maKho] && x.bai) lam[x.bai] = (lam[x.bai] || 0) + 1; }); });
  return { nb: nbDem, lam: lam };
}
/** Q3: chọn chương theo vòng có trọng số (đỏ 2 lần/tuần, vàng 1, xanh 1 lần/2 tuần), không lặp chương hôm qua. */
function nrChonChuong_(banDo, lich, day, boQua) {
  var homQua = (lich[nvAddDays_(day, -1)] || [])[0];
  var ds = banDo.filter(function (c) { return c.ten !== boQua && c.coBai; }); // chương không câu nào ghi Bài thì không chọn được bài (soát G-14)
  if (ds.length > 1 && homQua) { var x = ds.filter(function (c) { return c.ten !== homQua; }); if (x.length) ds = x; }
  var tu = nvAddDays_(day, -14);
  var diem = function (c) {
    var dem = 0;
    Object.keys(lich).forEach(function (d) { if (d >= tu && d < day && lich[d][0] === c.ten) dem++; });
    return NR_TAN[c.mau] * 2 - dem;
  };
  ds.sort(function (a, b) { return (diem(b) - diem(a)) || (NR_MAU_THU[a.mau] - NR_MAU_THU[b.mau]) || (a.pct - b.pct) || sortVi_(a.goc, b.goc); });
  return ds[0] || null;
}
/** Trong chương: bài có nhiều câu đỏ/vàng Sổ tay nhất; không có thì bài em làm ít câu nhất; bài đã ôn trong 7 ngày để sau. */
function nrChonBai_(c, dem, lich, day, boQua) {
  var gan = {};
  for (var i = 1; i <= 7; i++) { var x = lich[nvAddDays_(day, -i)]; if (x) gan[x[1]] = 1; }
  var bais = Object.keys(c.bai).filter(function (b) { return b !== boQua; });
  bais.sort(function (a, b) {
    return ((gan[a] ? 1 : 0) - (gan[b] ? 1 : 0)) || ((dem.nb[b] || 0) - (dem.nb[a] || 0)) || ((dem.lam[a] || 0) - (dem.lam[b] || 0)) ||
      (topicNo_(a) - topicNo_(b)) || sortVi_(a, b);
  });
  return bais[0] || '';
}
/** Bài hôm nay mới (hoặc bài đổi): { ngay, ch, goc, bai, doi } hoặc null. */
function nrBaiMoi_(st, chs, banDo, lich, day, cu) {
  var dem = nrDemBai_(st, chs);
  var byTen = {};
  chs.forEach(function (c) { byTen[c.ten] = c; });
  var chon = function (bd, boCh, boBai) {
    var c = nrChonChuong_(bd, lich, day, boCh);
    if (!c) return null;
    var b = nrChonBai_(byTen[c.ten], dem, lich, day, boBai);
    return b ? { ngay: day, ch: c.ten, goc: c.goc, bai: b, doi: 0 } : null;
  };
  if (!cu) return chon(banDo, '', '');
  // đổi bài: bài khác cùng chương; chương chỉ có một bài thì sang chương khác
  var c0 = byTen[cu.ch];
  var b2 = c0 ? nrChonBai_(c0, dem, lich, day, cu.bai) : '';
  if (b2) return { ngay: day, ch: cu.ch, goc: cu.goc, bai: b2, doi: 1 };
  var x = chon(banDo, cu.ch, '');
  if (x) x.doi = 1;
  return x;
}

/** Ghi riêng cột nuocRut (và nhiemVu nếu có), gọi trong khóa. */
function nrGhi_(sid, row, nr, them) {
  var obj = { nuocRut: JSON.stringify(nr) };
  if (them) Object.keys(them).forEach(function (k) { obj[k] = them[k]; });
  if (row) updateRow_('ThanhTich', row._row, obj, 'studentId', sid);
  else appendRows_('ThanhTich', [Object.assign({ studentId: sid, capNhat: fmtDateTime_(new Date()) }, obj)]);
}

/**
 * Trạng thái nước rút hôm nay (chọn bài hôm nay, ảnh tỉ lệ chương; một lần mỗi ngày, ghi trong khóa).
 * → { nr, banDo, chs, h }
 */
function nrEnsure_(st, ctx, now) {
  var row = xpRowOf_(st.id);
  var h = hhParse_(row && row.huyHieu);
  var chs = nrChuongDs_(ctx.khoi);
  var nr = nrParse_(row && row.nuocRut);
  var day = ctx.today;
  var coBai = chs.some(function (c) { return Object.keys(c.bai).length > 0; });
  var canBai = !ctx.cuoi7 && ctx.con > 0 && coBai;
  var het = function (x) { return x.k === ctx.ky.id && x.snap[day] && (!canBai || (x.bai && x.bai.ngay === day)); };
  // Em có bài cũ nhưng chưa từng được tính bộ đếm chương (chưa nộp bài nào từ Pha 14): tính từ bài cũ (soát G-5)
  var chMoi = null;
  if (!h.tl && !Object.keys(h.ch).length) {
    try { h.ch = nrChCu_(st); } catch (eCh) { h.ch = {}; try { console.error('nrChCu_: ' + (eCh && eCh.message || eCh)); } catch (x) { /* bỏ qua */ } }
    if (Object.keys(h.ch).length) chMoi = h.ch;
  }
  var ra = function (x) { return { nr: x, banDo: nrBanDo_(h, chs, nrSnap7_(x, day)), chs: chs, h: h }; };
  if (het(nr) && !chMoi) return ra(nr);
  var banDo0 = nrBanDo_(h, chs, null);
  var moi = canBai ? nrBaiMoi_(st, chs, banDo0, nr.k === ctx.ky.id ? nr.lich : {}, day, null) : null;
  var lap = function (x) { // trạng thái hôm nay từ trạng thái đang lưu
    if (x.k !== ctx.ky.id) { // kỳ mới: bắt đầu lại, ghi màu chương lúc bắt đầu (huy hiệu Lấp hổng)
      x = { k: ctx.ky.id, bd: day, mau0: {}, snap: {}, lich: {}, bai: null };
      banDo0.forEach(function (c) { x.mau0[c.ten] = c.thieu ? 'thieu' : c.mau; });
    }
    // chương lúc đầu chưa đủ câu, sau đó đủ câu mà dưới 50% → cũng là chương đỏ (Lấp hổng, thầy chốt 22/12)
    banDo0.forEach(function (c) { if (!c.thieu && c.mau === 'do' && x.mau0[c.ten] !== 'do') x.mau0[c.ten] = 'do'; });
    var snap = {};
    banDo0.forEach(function (c) { if (!c.thieu) snap[c.ten] = c.pct; });
    x.snap[day] = snap;
    Object.keys(x.snap).sort().slice(0, -NR_SNAP_GIU).forEach(function (d) { delete x.snap[d]; });
    if (canBai && (!x.bai || x.bai.ngay !== day) && moi) { x.bai = moi; x.lich[day] = [moi.ch, moi.bai]; }
    var tu = nvAddDays_(day, -NR_LICH_GIU);
    Object.keys(x.lich).forEach(function (d) { if (d < tu) delete x.lich[d]; });
    return x;
  };
  try {
    nr = nrKhoa_(function () {
      var r = xpRowOf_(st.id, true);
      var x = nrParse_(r && r.nuocRut), them = null;
      if (chMoi) { var h1 = hhParse_(r && r.huyHieu); if (!h1.tl && !Object.keys(h1.ch).length) { h1.ch = chMoi; hhGon_(h1); them = { huyHieu: JSON.stringify(h1) }; } }
      if (het(x) && !them) return x;
      if (!het(x)) x = lap(x);
      nrGhi_(st.id, r, x, them);
      return x;
    });
  } catch (eK) { // cả khối mở web cùng lúc, khóa bận: vẫn hiện thẻ (chọn bài không ngẫu nhiên), lần mở sau ghi (soát G-3)
    if (!(eK && eK.khoaBan)) throw eK;
    if (!het(nr)) nr = lap(nr);
  }
  return ra(nr);
}
/** Khóa của phần nước rút: chờ tối đa 5 giây; đã một lần hết giờ thì các bước sau trong cùng lần chạy không chờ nữa. */
function nrKhoa_(fn) {
  if (MEMO_.__nrBan) { var e = new Error('Máy chủ đang bận, em thử lại nhé.'); e.khoaBan = true; throw e; }
  try { return withLock_(fn, 5000); } catch (eK) { if (eK && eK.khoaBan) MEMO_.__nrBan = 1; throw eK; }
}
/** Bộ đếm chương tính từ bài cũ (không mở huy hiệu, không cộng gì khác). */
function nrChCu_(st) {
  var h = hhParse_(null);
  hhBaiCu_(st, '').forEach(function (b) { hhBai_(h, b, function () { /* không mở huy hiệu */ }); });
  return h.ch;
}

/* ---------- Đề thi thử hằng tuần ---------- */
function nrTTRows_(fresh) {
  return readTable_('ThiThu', fresh ? { fresh: true } : null).filter(function (r) { return str_(r.id); }).map(function (r) {
    var q = parseJson_(r.qids, {}) || {};
    ['TN', 'DS', 'TL'].forEach(function (t) { q[t] = Array.isArray(q[t]) ? q[t].map(str_).filter(String) : []; });
    var bo = parseJson_(r.boCau, []);
    return { id: str_(r.id), tuan: chuoiNgay_(r.tuan), khoi: Math.floor(num_(r.khoi)), kyThiId: str_(r.kyThiId), qids: q,
      thieu: parseJson_(r.thieu, {}) || {}, boCau: Array.isArray(bo) ? bo.map(str_) : [], taoLuc: str_(r.taoLuc), _row: r._row };
  });
}
function nrTTId_(tuan, khoi) { return 'TT-' + tuan + '-' + khoi; }
/**
 * Các đề thi thử của một kỳ (cũ → mới). Mỗi khối mỗi tuần chỉ có một đề, nên lấy theo khoảng tuần của kỳ chứ không theo
 * mã kỳ đã ghép đề (soát G-1: hai kỳ cùng khối khác lớp, xóa rồi khai lại, chuyển sang kỳ kế tiếp). Kèm đề ghép cho
 * chính kỳ này (thầy dời ngày thi). ky: { id, ngay, soNgay }.
 */
function nrTTKy_(rows, ky, khoi) {
  var tu = nrTuanCua_(nvAddDays_(ky.ngay, -(ky.soNgay || nrSoNgayMacDinh_()))), den = nvAddDays_(ky.ngay, -NR_TT_MIN_NGAY);
  return rows.filter(function (r) { return r.khoi === khoi && (r.kyThiId === ky.id || (r.tuan >= tu && r.tuan <= den)); })
    .sort(function (a, b) { return a.tuan < b.tuan ? -1 : 1; });
}
/** yyyy-MM-dd → thứ Hai của tuần đó (giờ VN). */
function nrTuanCua_(d) { return xpWeek_(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 5)); }
/** Kỳ dùng để đánh số tuần của một đề: kỳ của lớp (nếu biết), không thì kỳ đã ghép đề. */
function nrKyDanhSo_(tt, lop, now) {
  var ds = nrKyDs_();
  var x = lop ? nrKyCua_(lop, dayOf_(now), ds) : null;
  return (x && x.k) || ds.filter(function (k) { return k.id === tt.kyThiId; })[0] || null;
}
/** Thứ tự tuần (1, 2, …) của đề trong các đề thi thử của kỳ. */
function nrTTSo_(rows, tt, ky) {
  var cung = ky ? nrTTKy_(rows, ky, tt.khoi) : [];
  var i = cung.map(function (r) { return r.id; }).indexOf(tt.id);
  if (i >= 0) return i + 1;
  cung = rows.filter(function (r) { return r.khoi === tt.khoi && r.kyThiId === tt.kyThiId; }).sort(function (a, b) { return a.tuan < b.tuan ? -1 : 1; });
  return Math.max(1, cung.map(function (r) { return r.id; }).indexOf(tt.id) + 1);
}
function nrQidsTT_(tt) { return tt.qids.TN.concat(tt.qids.DS, tt.qids.TL); }

/**
 * Chọn câu cho đề: mỗi phần lấy câu chưa dùng (không trong `dung`), rải các chương theo số câu còn của chương
 * (chia phần dư lớn nhất), trong chương lấy ngẫu nhiên. → { TN:[maKho], DS, TL }
 */
function nrChonCau_(chs, dung, want) {
  var out = { TN: [], DS: [], TL: [] };
  ['TN', 'DS', 'TL'].forEach(function (t) {
    var con = chs.map(function (c) { return shuffle_(c.rows.filter(function (x) { return x.loai === t && !dung[x.maKho]; }).map(function (x) { return x.maKho; })); });
    var tong = con.reduce(function (a, l) { return a + l.length; }, 0);
    var can = Math.min(want[t] || 0, tong);
    if (!can) return;
    var lay = con.map(function (l) { return Math.floor(l.length * can / tong); });
    var du = can - lay.reduce(function (a, b) { return a + b; }, 0);
    con.map(function (l, i) { return { i: i, r: l.length * can / tong - lay[i] }; }).sort(function (a, b) { return (b.r - a.r) || (a.i - b.i); })
      .forEach(function (o) { if (du > 0 && lay[o.i] < con[o.i].length) { lay[o.i]++; du--; } });
    con.forEach(function (l, i) { l.slice(0, lay[i]).forEach(function (m) { out[t].push(m); dung[m] = 1; }); });
  });
  return out;
}
/** Năm học của một ngày yyyy-MM-dd (tính từ 01/07). */
function nrNamHoc_(d) { return +d.slice(0, 4) - (d.slice(5, 7) < '07' ? 1 : 0); }
/** Câu đã ra ở các đề thi thử của khối trong năm học của `tuan` (kèm câu thầy bỏ). */
function nrDaDung_(rows, khoi, bo, tuan) {
  var nam = nrNamHoc_(tuan); // thầy chốt 22/12: chỉ tránh lặp trong cùng năm học; câu thầy đã bỏ thì không bao giờ lấy lại. KT-4: đề cách nhau ≤ 60 ngày cũng không lặp (kỳ thi vắt qua 01/07)
  var dung = {};
  rows.forEach(function (r) { if (r.khoi === khoi && r.id !== bo) { (nrNamHoc_(r.tuan) === nam || Math.abs(nvDaysBetween_(r.tuan, tuan)) <= 60 ? nrQidsTT_(r) : []).concat(r.boCau).forEach(function (m) { dung[m] = 1; }); } });
  return dung;
}
/** Đề đang thiếu câu mà kho nay có thêm câu, và chưa có bài nộp → ghép bù được (soát G-2). */
function nrBuDuoc_(tt, rows, khoi) {
  var t = ['TN', 'DS', 'TL'].filter(function (k) { return num_(tt.thieu[k]) > 0; });
  if (!t.length) return false;
  var dung = nrDaDung_(rows, khoi, '', tt.tuan);
  if (!nrChuongDs_(khoi).some(function (c) { return c.rows.some(function (x) { return t.indexOf(x.loai) >= 0 && !dung[x.maKho]; }); })) return false;
  return !rowsWhere_('KetQuaLuyenTap', 'examId', tt.id).length;
}
/** Đề thi thử của tuần cho khối (ghép một lần trong khóa; cả khối dùng chung). Kho hết câu → null, không ghi đề rỗng. */
function nrGhep_(ky, khoi, tuan, now) {
  var id = nrTTId_(tuan, khoi);
  var tim = function (rows) { return rows.filter(function (r) { return r.id === id; })[0]; };
  var rows0 = nrTTRows_(), cu = tim(rows0);
  if (cu && !nrBuDuoc_(cu, rows0, khoi)) return cu;
  if (!cu) { // kho hết câu: không vào khóa mỗi lần mở trang
    var dung0 = nrDaDung_(rows0, khoi, '', tuan);
    if (!nrChuongDs_(khoi).some(function (c) { return c.rows.some(function (x) { return !dung0[x.maKho]; }); })) return null;
  }
  return nrKhoa_(function () {
    var rows = nrTTRows_(true);
    var r0 = tim(rows);
    if (r0) {
      delete MEMO_['__rw_KetQuaLuyenTap\u0001examId\u0001' + id]; delete MEMO_.__si_KetQuaLuyenTap;
      if (!nrBuDuoc_(r0, rows, khoi)) return r0;
      var bu = nrChonCau_(nrChuongDs_(khoi), nrDaDung_(rows, khoi, '', tuan), r0.thieu);
      ['TN', 'DS', 'TL'].forEach(function (t) {
        r0.qids[t] = r0.qids[t].concat(bu[t]);
        var n = (num_(r0.thieu[t]) || 0) - bu[t].length;
        if (n > 0) r0.thieu[t] = n; else delete r0.thieu[t];
      });
      updateRow_('ThiThu', r0._row, { qids: JSON.stringify(r0.qids), thieu: JSON.stringify(r0.thieu) }, 'id', id);
      return r0;
    }
    var q = nrChonCau_(nrChuongDs_(khoi), nrDaDung_(rows, khoi, '', tuan), NR_TT_CAU);
    if (!q.TN.length && !q.DS.length && !q.TL.length) return null;
    var thieu = {};
    ['TN', 'DS', 'TL'].forEach(function (t) { if (q[t].length < NR_TT_CAU[t]) thieu[t] = NR_TT_CAU[t] - q[t].length; });
    var obj = { id: id, tuan: tuan, khoi: khoi, kyThiId: ky.id, qids: JSON.stringify(q), thieu: JSON.stringify(thieu), boCau: '[]', taoLuc: fmtDateTime_(new Date(now)) };
    appendRows_('ThiThu', [obj]);
    return { id: id, tuan: tuan, khoi: khoi, kyThiId: ky.id, qids: q, thieu: thieu, boCau: [], taoLuc: obj.taoLuc };
  });
}
/**
 * Đề thi thử em làm tuần này: đề tuần này (ghép nếu còn từ 3 ngày tới kỳ thi), không thì đề tuần trước của kỳ.
 * ghep = false: chỉ đọc, không ghép.
 */
function nrDeTuan_(ctx, now, ghep) {
  if (ctx.con < 0 || !ctx.khoi) return null;
  var tuan = xpWeek_(now), ds = nrTTKy_(nrTTRows_(), ctx.ky, ctx.khoi);
  var cua = function (w) { return ds.filter(function (r) { return r.id === nrTTId_(w, ctx.khoi) && nrQidsTT_(r).length; })[0]; };
  var tt = cua(tuan);
  if (ghep && ctx.con >= NR_TT_MIN_NGAY && nrChuongDs_(ctx.khoi).length) tt = nrGhep_(ctx.ky, ctx.khoi, tuan, now) || tt;
  if (!tt) tt = cua(xpPrevWeek_(tuan));
  return tt || null;
}
/** Câu của đề thi thử em chưa làm lượt đầu: đề nhanh / tự tạo lấy sau cùng, để em không gặp trước (soát G-12). */
function nrCauGiu_(st, mine) {
  try {
    var now = Date.now(), ctx = nrCtx_(st, now);
    var d = ctx ? nrDeTuan_(ctx, now, false) : null;
    return d && !nrLuotDau_(mine)[d.id] ? nrQidsTT_(d) : [];
  } catch (e) { return []; }
}
/** Bài thi thử chưa tính (nộp trắng / quá sơ sài, ghi dấu ở Ghi chú lúc nộp). */
function nrChuaTinh_(r) { return str_(r.kieu) === 'THI_THU' && str_(r.ghiChu).indexOf(NR_CHUA_TINH) >= 0; }
/** Em còn được làm lượt đầu của đề này → chưa hiện lời giải ở bài chưa tính (không thì nộp trắng để xem đáp án rồi làm lại). */
function nrGiuLoiGiai_(r) {
  if (!nrChuaTinh_(r)) return false;
  var sid = str_(r.studentId);
  if (nrLuotDau_(rowsWhere_('KetQuaLuyenTap', 'studentId', sid))[str_(r.examId)]) return false;
  try { // KT-6: đề không còn làm được (sang tuần mới, hết nước rút) thì hiện lời giải
    var st = activeStudents_().filter(function (x) { return x.id === sid; })[0], now = Date.now();
    var ctx = st ? nrCtx_(st, now) : null, d = ctx ? nrDeTuan_(ctx, now, false) : null;
    return !!d && d.id === str_(r.examId);
  } catch (e) { return true; }
}
/** KT-1: bài chưa tính mà còn làm lại được thì không cho biết điểm, số câu đúng (nộp nhiều lần sẽ dò ra đáp án). */
function nrGiauDiem_(o, giu) {
  if (!giu) return o;
  o.diem = o.diemGoc = o.soCauDung = o.mucTieu = null;
  o.giuDiem = true;
  return o;
}
/** KT-7: mở lại bài thi thử đã nộp → thẻ kết quả như lúc vừa nộp (so với các bài trước nó). */
function nrGanKetQua_(view, r) {
  if (str_(r.kieu) !== 'THI_THU') return view;
  try {
    var all = rowsWhere_('KetQuaLuyenTap', 'studentId', str_(r.studentId)), i = all.map(function (x) { return str_(x.id); }).indexOf(str_(r.id));
    var ds = parseJson_(r.chiTiet, []), map = practiceQuestions_(ds.map(function (d) { return d.q; }).filter(Boolean));
    view.thiThu = nrKetQua_({ id: str_(r.studentId), lop: str_(r.lop) }, { tt: str_(r.examId) }, ds.map(function (d) { return map[d.q] || {}; }),
      { max: r.diemToiDa, items: ds.map(function (d) { return { loai: d.l, score: d.sc, max: d.m, answered: d.l === 'DS' ? /[DS]/.test(str_(d.a)) : str_(d.a).trim() !== '' }; }) }, r, i < 0 ? all : all.slice(0, i));
  } catch (e) { try { console.error('nrGanKetQua_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ } }
  return view;
}
/** Lượt đầu (bài sớm nhất được tính) mỗi đề thi thử trong các bài luyện của em. → { ttId: hàng } */
function nrLuotDau_(rows) {
  var dau = {};
  rows.filter(function (r) { return str_(r.kieu) === 'THI_THU' && /^TT-/.test(str_(r.examId)) && !nrChuaTinh_(r); })
    .map(function (r, i) { return { r: r, t: timeOf_(r.nopLuc) || 0, i: i }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); })
    .forEach(function (x) { var id = str_(x.r.examId); if (!dau[id]) dau[id] = x.r; });
  return dau;
}
/** Điểm từng phần (thang 10) của một bài từ chi tiết đã chấm. */
function nrPhan_(items) {
  var s = { TN: 0, DS: 0, TL: 0 }, m = { TN: 0, DS: 0, TL: 0 }, tong = 0;
  items.forEach(function (d) { var l = str_(d.l || d.loai); if (!(l in s)) return; s[l] += num_(d.sc != null ? d.sc : d.score); m[l] += num_(d.m != null ? d.m : d.max); });
  tong = m.TN + m.DS + m.TL;
  var k = tong > 0 ? 10 / tong : 0;
  return { I: [round2_(s.TN * k), round2_(m.TN * k)], II: [round2_(s.DS * k), round2_(m.DS * k)], III: [round2_(s.TL * k), round2_(m.TL * k)] };
}
/** Đường tiến bộ: lượt đầu các đề thi thử của kỳ (cũ → mới). */
function nrTienBo_(st, ky, khoi, mine) {
  var rows = nrTTKy_(nrTTRows_(), ky, khoi);
  var dau = nrLuotDau_(mine || rowsWhere_('KetQuaLuyenTap', 'studentId', st.id));
  var ds = rows.map(function (r, i) {
    var x = dau[r.id];
    var o = { id: r.id, so: i + 1, tuan: r.tuan, daLam: !!x };
    if (x) { o.kq = str_(x.id); o.diem = round2_(num_(x.diem)); o.ngay = str_(x.nopLuc).slice(0, 5); o.phan = nrPhan_(parseJson_(x.chiTiet, [])); if (str_(x.ghiChu)) o.ghiChu = str_(x.ghiChu); }
    return o;
  });
  // đề của kỳ khác, từ trước khi kỳ này được khai: em không làm được nữa nên chỉ giữ đề em đã làm
  var tao = timeOf_(ky.taoLuc), tuTao = tao ? xpWeek_(tao) : '';
  ds = ds.filter(function (o, i) { return o.daLam || rows[i].kyThiId === ky.id || o.tuan >= tuTao; });
  var lam = ds.filter(function (x) { return x.daLam; });
  var ba = lam.slice(-3).map(function (x) { return x.diem; });
  return { ds: ds, soDe: lam.length, hienTai: ba.length ? round2_(avg_(ba)) : null, soTinh: ba.length };
}

/** Kết quả thêm của bài thi thử vừa nộp (lượt đầu, 3 phần, so tuần trước, 3 bài mất điểm). mine: bài luyện TRƯỚC bài này. */
function nrKetQua_(st, p, qs, graded, result, mine) {
  var dau = nrLuotDau_(mine);
  var chuaTinh = !dau[str_(p.tt)] && nrChuaTinh_(result);
  var lanDau = !dau[str_(p.tt)] && !chuaTinh;
  var rows = nrTTRows_(), tt = rows.filter(function (r) { return r.id === str_(p.tt); })[0];
  var truoc = null;
  var ky = tt ? nrKyDanhSo_(tt, st.lop, Date.now()) : null;
  if (tt) {
    (ky ? nrTTKy_(rows, ky, tt.khoi) : rows.filter(function (r) { return r.khoi === tt.khoi && r.kyThiId === tt.kyThiId; }))
      .filter(function (r) { return r.tuan < tt.tuan; }).sort(function (a, b) { return a.tuan < b.tuan ? 1 : -1; })
      .some(function (r) { if (dau[r.id]) { truoc = round2_(num_(dau[r.id].diem)); return true; } return false; });
  }
  var mx = num_(graded.max) || 0, mat = {};
  graded.items.forEach(function (g, i) {
    var q = qs[i] || {}, b = str_(q.bai) || 'Chưa rõ bài';
    var m = mat[b] || (mat[b] = { bai: b, chuong: hhTenChuong_(q.chuong), mat: 0, sai: 0, cau: 0 });
    m.cau++;
    var lost = num_(g.max) - num_(g.score);
    if (lost > 1e-9) { m.sai++; m.mat += lost; }
  });
  var baiMat = Object.keys(mat).map(function (k) { return mat[k]; }).filter(function (m) { return m.mat > 1e-9; })
    .sort(function (a, b) { return (b.mat - a.mat) || (b.sai - a.sai) || sortVi_(a.bai, b.bai); }).slice(0, 3)
    .map(function (m) { return { bai: m.bai, chuong: m.chuong, mat: mx ? round2_(m.mat / mx * 10) : 0, sai: m.sai, cau: m.cau }; });
  var diem = round2_(num_(result.diem));
  var out = { id: str_(p.tt), lanDau: lanDau, so: tt ? nrTTSo_(rows, tt, ky) : 1, phan: nrPhan_(graded.items), truoc: truoc, baiMat: baiMat };
  if (chuaTinh) {
    out.chuaTinh = 1;
    out.thieu = xpSerious_(graded.items, num_(result.thoiGianGiay), num_(p.dur) || nrPhut_() * 60) || 'IT_GIO'; // IT_CAU | IT_GIO
    if (nrGiuLoiGiai_(result)) { out.giu = 1; delete out.phan; delete out.baiMat; } // KT-1
  }
  if (lanDau && truoc != null && diem - truoc >= 1 - 1e-9) out.len = 1;
  return out;
}

/* ---------- Nhiệm vụ tăng cường (dùng lại Pha 11) ---------- */
/** Bối cảnh cho bộ nhiệm vụ nước rút, hoặc null (không ở nước rút / sau ngày thi). */
function nrNvCtx_(st, now) {
  var ctx = nrCtx_(st, now);
  if (!ctx || ctx.con < 0) return null;
  var e = nrEnsure_(st, ctx, now);
  var tt = null;
  if (practiceOn_()) {
    var d = nrDeTuan_(ctx, now, true);
    if (d) tt = { id: d.id, so: nrTTSo_(nrTTRows_(), d, ctx.ky), daLam: !!nrLuotDau_(rowsWhere_('KetQuaLuyenTap', 'studentId', st.id))[d.id] };
  }
  return { ctx: ctx, bai: e.nr.bai && e.nr.bai.ngay === ctx.today ? e.nr.bai : null, tt: tt };
}
/** Q7: A thi thử / đề thầy / ôn bài; B ôn bài hôm nay / sửa Sổ tay; C như cũ. 7 ngày cuối: A thi thử, B sửa câu đỏ. Ngày trước kỳ thi: không giao. */
function nrNvPick_(st, now, x) {
  var ctx = x.ctx, ds = [], alt = {};
  if (ctx.con <= 1 || ctx.nghi) return { ds: [], alt: {}, nr: 1 };
  var c = nvCands_(st, now);
  var pOn = practiceOn_();
  var tt = x.tt && !x.tt.daLam && pOn ? { ma: 'THI_THU', can: 1, goi: { id: x.tt.id, so: x.tt.so }, chu: 'Đề thi thử tuần ' + x.tt.so + ' (' + nrPhut_() + ' phút)',
    vs: 'Cả khối ' + ctx.khoi + ' cùng đề · làm lúc nào trong tuần cũng được' } : null;
  var on = x.bai && pOn ? { ma: 'ON_BAI', can: 1, goi: { bai: x.bai.bai, chuong: x.bai.ch }, chu: 'Ôn bài hôm nay: đề nhanh ' + quickConf_().phut + ' phút',
    vs: x.bai.bai + ' · ' + x.bai.ch } : null;
  var sua = c.B.filter(function (t) { return t.ma === 'SUA_CAU'; })[0] || null;
  var A, B, C = null;
  if (ctx.cuoi7) {
    A = tt;
    B = sua ? Object.assign({}, sua, { chu: 'Sửa ' + sua.can + ' câu đỏ/vàng trong Sổ tay', vs: '7 ngày cuối: ôn lại câu em từng sai' }) : null;
  } else {
    A = tt || c.A.filter(function (t) { return t.ma === 'DE_THI'; })[0] || on;
    B = A === on ? (sua || c.B[0] || null) : (on || sua || c.B[0] || null);
    C = c.C[0] || null;
    if (C) alt.C = c.C.length - 1;
  }
  if (A) ds.push(nvTask_(A, 'A'));
  if (B) ds.push(nvTask_(B, 'B'));
  if (C) ds.push(nvTask_(C, 'C'));
  return { ds: ds, alt: alt, nr: 1 };
}

/* ---------- Huy hiệu mở lúc xem (Lấp hổng, Về đích) ---------- */
function nrHhMo_(st, ids, now) {
  if (!ids.length) return [];
  try {
    return nrKhoa_(function () {
      var row = xpRowOf_(st.id, true), s = xpState_(row, now);
      var h = s.hh || hhParse_(null), day = dayOf_(now), moi = [];
      ids.forEach(function (id) { if (!h.co[id] && hhInfo_(id)) { h.co[id] = day; moi.push(id); } });
      if (!moi.length) return [];
      h.moi = h.moi.concat(moi.filter(function (id) { return h.moi.indexOf(id) < 0; })).slice(-HH_MOI_MAX);
      hhGhi_(st.id, row, h);
      return moi;
    });
  } catch (e) { try { console.error('nrHhMo_: ' + (e && e.message || e)); } catch (x) { /* bỏ qua */ } return []; }
}

/* ---------- Học sinh ---------- */
/** Phần nr của trang chủ (null khi không ở nước rút). */
function nrTrangChu_(st, now, day) {
  var ctx = nrCtx_(st, now);
  if (!ctx) return null;
  var e = nrEnsure_(st, ctx, now);
  var mine = rowsWhere_('KetQuaLuyenTap', 'studentId', st.id);
  var tb = nrTienBo_(st, ctx.ky, ctx.khoi, mine);
  var out = { kyThi: { id: ctx.ky.id, ten: ctx.ky.ten, ngay: nrNgayVn_(ctx.ky.ngay) }, conNgay: ctx.con, soNgay: ctx.soNgay, cuoi7: ctx.cuoi7 ? 1 : 0,
    homThi: ctx.con === 0 ? 1 : 0, sauThi: ctx.con < 0 ? 1 : 0, nghi: ctx.nghi ? 1 : 0, phut: nrPhut_(), diemHienTai: tb.hienTai, soDe: tb.soDe };
  var b = e.nr.bai;
  if (b && b.ngay === ctx.today && !ctx.cuoi7 && ctx.con > 0) {
    var c = e.banDo.filter(function (x) { return x.ten === b.ch; })[0] || {};
    out.baiHomNay = { chuong: b.ch, goc: b.goc, bai: b.bai, mau: c.mau || '', n: c.n || 0, pct: c.pct || 0, thieu: c.thieu || 0 };
    var nvN = nvParse_((xpRowOf_(st.id) || {}).nhiemVu);
    out.doiDuoc = b.doi || nrOnXong_(nvN, ctx.today) ? 0 : 1; // ôn xong thì thôi đổi
    if (!b.doi && !out.doiDuoc) out.onXong = 1;
  }
  if (ctx.con >= 0 && practiceOn_()) {
    var d = null;
    try { d = nrDeTuan_(ctx, now, true); } catch (eD) { if (!(eD && eD.khoaBan)) throw eD; } // khóa bận: lần mở sau ghép (soát G-3)
    if (d) {
      tb = nrTienBo_(st, ctx.ky, ctx.khoi, mine); // có thể vừa ghép đề mới
      var x = tb.ds.filter(function (r) { return r.id === d.id; })[0] || {};
      out.thiThu = { id: d.id, so: nrTTSo_(nrTTRows_(), d, ctx.ky), daLam: x.daLam ? 1 : 0, diem: x.daLam ? x.diem : null, thieu: d.thieu, soCau: nrQidsTT_(d).length };
    }
  }
  // Huy hiệu mở lúc xem: Lấp hổng (chương đỏ lúc bắt đầu nay xanh), Về đích (ngày thi / ngày sau, làm mọi đề thi thử)
  var mo = [];
  if (e.banDo.some(function (c) { return e.nr.mau0[c.ten] === 'do' && c.mau === 'xanh'; })) mo.push('nrLap');
  if (ctx.con <= 0 && tb.ds.length && tb.ds.every(function (r) { return r.daLam; })) mo.push('nrDich');
  mo = mo.filter(function (id) { return !e.h.co[id] && hhInfo_(id); }); // đã có / thầy tắt thì không vào khóa mỗi lần mở trang (soát G-7)
  var moi = nrHhMo_(st, mo, now);
  if (moi.length && hhOn_()) out.huyHieuMoi = moi.map(function (id) { return hhInfo_(id); }).filter(Boolean);
  if (ctx.con < 0) { // tổng kết nước rút
    var lam = tb.ds.filter(function (r) { return r.daLam; });
    var lich = {};
    try { lich = chuoiParse_(xpRowOf_(st.id)).lich; } catch (eL) { lich = {}; }
    var soNg = Math.max(0, nvDaysBetween_(e.nr.bd || ctx.today, ctx.ky.ngay));
    if (soNg || lam.length) out.tongKet = { soNgay: soNg, soDe: lam.length, dau: lam.length ? lam[0].diem : null, cuoi: lam.length ? lam[lam.length - 1].diem : null,
      lenXanh: e.banDo.filter(function (c) { return c.mau === 'xanh' && e.nr.mau0[c.ten] && e.nr.mau0[c.ten] !== 'xanh'; }).length,
      ngayHoc: Object.keys(lich).filter(function (k) { return lich[k] === 'h' && k >= (e.nr.bd || '') && k <= ctx.ky.ngay; }).length };
  }
  return out;
}

/** Trang Nước rút: bản đồ chương, lộ trình 7 ngày tới, đường tiến bộ, huy hiệu Về đích. */
function apiNuocRut_(req) {
  var st = requireStudent_(req);
  if (!nrOn_()) throw new Error(NR_OFF);
  var now = Date.now(), ctx = nrCtx_(st, now);
  if (!ctx) return { bat: false };
  var out = nrTrangChu_(st, now) || {};
  var e = nrEnsure_(st, ctx, now);
  out.bat = true;
  out.banDo = e.banDo.map(function (c) { return { ten: c.ten, goc: c.goc, n: c.n, pct: c.pct, mau: c.mau, thieu: c.thieu, xu: c.xu }; });
  // lộ trình dự kiến 7 ngày tới (theo màu chương hôm nay; bài thật chọn vào sáng mỗi ngày)
  var lich = {}, chs = e.chs, byTen = {};
  Object.keys(e.nr.lich).forEach(function (d) { lich[d] = e.nr.lich[d]; });
  chs.forEach(function (c) { byTen[c.ten] = c; });
  var dem = { nb: {}, lam: {} };
  var tuoi = [];
  for (var i = 0; i < 7; i++) {
    var d = nvAddDays_(ctx.today, i), con = ctx.con - i;
    if (con < 0) break;
    var o = { ngay: d, con: con };
    if (con === 0) o.loai = 'THI';
    else if (con === 1) o.loai = 'NGHI';
    else if (con <= NR_CUOI) o.loai = 'SO_TAY';
    else if (i === 0 && e.nr.bai && e.nr.bai.ngay === d) { o.loai = 'BAI'; o.chuong = e.nr.bai.ch; o.bai = e.nr.bai.bai; }
    else {
      var c = nrChonChuong_(e.banDo, lich, d, '');
      var b = c ? nrChonBai_(byTen[c.ten], dem, lich, d, '') : '';
      if (b) { o.loai = 'BAI'; o.chuong = c.ten; o.bai = b; lich[d] = [c.ten, b]; } else o.loai = 'SO_TAY';
    }
    if (o.chuong) { var m = e.banDo.filter(function (x) { return x.ten === o.chuong; })[0]; o.mau = m ? m.mau : ''; }
    tuoi.push(o);
  }
  out.lich7 = tuoi;
  out.tienBo = nrTienBo_(st, ctx.ky, ctx.khoi);
  if (hhOn_()) {
    var h = hhParse_((xpRowOf_(st.id) || {}).huyHieu);
    out.veDich = HH_DS.filter(function (d) { return d[1] === 'nr'; }).map(function (d) { return hhInfo_(d[0]); }).filter(Boolean)
      .map(function (x) { var dd = hhDanhMuc_().by[x.id]; var v = { id: x.id, icon: x.icon, ten: x.ten, moTa: x.moTa, co: h.co[x.id] || '' }; if (!v.co && dd.dk && dd.n > 1) v.tienDo = [Math.min(num_(h.dem[dd.dk]) || 0, dd.n), dd.n]; return v; });
  }
  return out;
}

/** Em đổi bài hôm nay (1 lần/ngày). Nhiệm vụ Ôn bài hôm nay chưa làm thì đổi theo. */
/** Nhiệm vụ "Ôn bài hôm nay" đã xong? */
function nrOnXong_(nv, day) { return !!nv && nv.ngay === day && nv.ds.some(function (t) { return t.ma === 'ON_BAI' && (t.xong || t.da); }); }
function apiNuocRutDoiBai_(req) {
  var st = requireStudent_(req);
  if (!nrOn_()) throw new Error(NR_OFF);
  var now = Date.now(), ctx = nrCtx_(st, now);
  if (!ctx || ctx.cuoi7 || ctx.con <= 0) throw new Error('Hôm nay không có bài ôn để đổi.');
  var e = nrEnsure_(st, ctx, now);
  var cu = e.nr.bai;
  if (!cu || cu.ngay !== ctx.today) throw new Error('Hôm nay chưa có bài ôn, em tải lại trang nhé.');
  if (cu.doi) throw new Error('Hôm nay em đã đổi bài 1 lần rồi.');
  var lich = {};
  Object.keys(e.nr.lich).forEach(function (d) { if (d !== ctx.today) lich[d] = e.nr.lich[d]; });
  var moi = nrBaiMoi_(st, e.chs, e.banDo, lich, ctx.today, cu);
  if (!moi) throw new Error('Không còn bài khác để đổi.');
  return withLock_(function () {
    var r = xpRowOf_(st.id, true);
    var x = nrParse_(r && r.nuocRut);
    if (!x.bai || x.bai.ngay !== ctx.today) throw new Error('Bài hôm nay đã thay đổi, em tải lại trang nhé.');
    if (x.bai.doi) throw new Error('Hôm nay em đã đổi bài 1 lần rồi.');
    x.bai = moi; x.lich[ctx.today] = [moi.ch, moi.bai];
    var them = null;
    var nv = nvParse_(r && r.nhiemVu);
    if (nrOnXong_(nv, ctx.today)) throw new Error('Em đã ôn xong bài hôm nay rồi. Mai có bài mới.');
    if (nv && nv.ngay === ctx.today) {
      var t = nv.ds.filter(function (y) { return y.ma === 'ON_BAI' && !y.da && !y.xong; })[0];
      if (t) { t.goi = { bai: moi.bai, chuong: moi.ch }; t.vs = moi.bai + ' · ' + moi.ch; them = { nhiemVu: JSON.stringify(nv) }; }
    }
    nrGhi_(st.id, r, x, them);
    var c = e.banDo.filter(function (y) { return y.ten === moi.ch; })[0] || {};
    return { baiHomNay: { chuong: moi.ch, goc: moi.goc, bai: moi.bai, mau: c.mau || '', n: c.n || 0, pct: c.pct || 0, thieu: c.thieu || 0 }, doiDuoc: 0 };
  });
}

/** Phát đề thi thử tuần (Kiểu THI_THU). Lượt đầu là lượt tính; làm lại được ("Lượt luyện lại"). */
function apiThiThuStart_(req) {
  var st = requireStudent_(req);
  if (!nrOn_()) throw new Error(NR_OFF);
  requirePracticeOn_();
  var now = Date.now(), ctx = nrCtx_(st, now);
  if (!ctx || ctx.con < 0) throw new Error('Em chưa ở chế độ nước rút trước kỳ thi.');
  var tt = nrDeTuan_(ctx, now, true);
  if (!tt) throw new Error('Tuần này chưa có đề thi thử (kho luyện tập chưa đủ câu). Em báo thầy nhé.');
  var qids = nrQidsTT_(tt);
  if (!qids.length) throw new Error('Kho luyện tập chưa có câu để ghép đề thi thử. Em báo thầy nhé.');
  var so = nrTTSo_(nrTTRows_(), tt, ctx.ky);
  var notes = [];
  ['TN', 'DS', 'TL'].forEach(function (t) { var n = num_(tt.thieu[t]); if (n > 0) notes.push(PART_NAME_[t] + ': ' + (NR_TT_CAU[t] - n) + '/' + NR_TT_CAU[t] + ' câu (kho chưa đủ).'); });
  var daLam = !!nrLuotDau_(rowsWhere_('KetQuaLuyenTap', 'studentId', st.id))[tt.id];
  if (daLam) notes.unshift('Lượt luyện lại: chỉ lượt đầu tính vào đường tiến bộ.');
  var res = practiceIssue_(st, 'THI_THU', qids, null, nrPhut_(), 'Đề thi thử tuần ' + so + ' — khối ' + ctx.khoi, notes, null, { tt: tt.id });
  res.thiThu = { id: tt.id, so: so, lanDau: !daLam };
  return res;
}

/* ---------- Giáo viên ---------- */
/** Cảnh báo kho cho một khối: số câu từng phần còn chưa ra, đủ cho mấy đề không lặp. */
function nrCanhBao_(k, khoi, rows, today) {
  var chs = nrChuongDs_(khoi), dung = nrDaDung_(rows, khoi, '', today);
  var con = { TN: 0, DS: 0, TL: 0 }, kho = { TN: 0, DS: 0, TL: 0 };
  chs.forEach(function (c) { c.rows.forEach(function (x) { kho[x.loai]++; if (!dung[x.maKho]) con[x.loai]++; }); });
  var soDe = Math.min.apply(null, ['TN', 'DS', 'TL'].map(function (t) { return Math.floor(con[t] / NR_TT_CAU[t]); }));
  var conNgay = nvDaysBetween_(today, k.ngay), soNgay = k.soNgay || nrSoNgayMacDinh_();
  var tu = conNgay > soNgay ? nvAddDays_(k.ngay, -soNgay) : today;
  var w0 = nrTuanCua_(tu), can = 0;
  var cuoi = nvAddDays_(k.ngay, -NR_TT_MIN_NGAY);
  for (var w = w0; w <= cuoi && can < 30; w = nvAddDays_(w, 7)) {
    if (!rows.some(function (r) { return r.id === nrTTId_(w, khoi); })) can++;
  }
  var thieu = ['TN', 'DS', 'TL'].filter(function (t) { return con[t] < NR_TT_CAU[t] * can; })
    .map(function (t) { return { phan: PART_NAME_[t], co: con[t], can: NR_TT_CAU[t] * can, deDu: Math.floor(con[t] / NR_TT_CAU[t]) }; });
  return { khoi: khoi, kho: kho, con: con, soChuong: chs.length, soDe: soDe, deCan: can, thieu: thieu };
}

function apiAdminKyThi_(req) {
  requireTeacher_(req);
  var op = str_(req.op) || 'ds';
  var now = Date.now(), today = dayOf_(now);
  if (op === 'luu' || op === 'xoa') {
    var k = req.ky || {};
    var id = str_(k.id || req.id);
    withLock_(function () {
      var ds = nrKyDs_(true);
      var cu = id ? ds.filter(function (x) { return x.id === id; })[0] : null;
      if (id && !cu) throw new Error('Không tìm thấy kỳ thi này.');
      if (op === 'xoa') { deleteRows_('KyThi', [cu._row], 'id', [cu.id]); return; }
      var ten = str_(k.ten).replace(/\s+/g, ' ').trim();
      if (!ten || ten.length > 80) throw new Error('Tên kỳ thi từ 1 đến 80 ký tự.');
      var ngay = chuoiNgay_(k.ngay);
      if (!ngay || chuoiNghiParse_(nrNgayVn_(ngay)).sai.length) throw new Error('Ngày thi — ghi dạng 25/06/2027.');
      var lop = nrLopMuc_(k.lop);
      if (!lop.length) throw new Error('Chọn lớp hoặc khối áp dụng (VD: 12 hoặc 12A1, 12A2).');
      if (lop.some(function (t) { return !/^\d+$/.test(t) && !studentGrade_(t); })) throw new Error('Lớp áp dụng phải bắt đầu bằng khối, VD: 12 hoặc 12A1.');
      var sn = str_(k.soNgay);
      if (sn && !(/^\d+$/.test(sn) && +sn >= NR_SO_NGAY_MIN && +sn <= NR_SO_NGAY_MAX)) throw new Error('Số ngày nước rút — trống (mặc định) hoặc số nguyên từ 3 đến 120.');
      var obj = { id: cu ? cu.id : 'KT' + now.toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(),
        ten: ten, ngay: nrNgayVn_(ngay), lop: lop.join(', '), soNgay: sn, bat: k.bat === false || str_(k.bat).toUpperCase() === 'KHONG' ? 'KHONG' : 'CO',
        taoLuc: cu ? '' : fmtDateTime_(new Date(now)) };
      if (cu) { delete obj.taoLuc; updateRow_('KyThi', cu._row, obj, 'id', cu.id); } else appendRows_('KyThi', [obj]);
    });
  }
  var rows = nrTTRows_();
  var ds = nrKyDs_(op !== 'ds').sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : 0; }).map(function (k) {
    var con = nvDaysBetween_(today, k.ngay), soNgay = k.soNgay || nrSoNgayMacDinh_();
    var khoi = nrKhoiCuaKy_(k);
    return { id: k.id, ten: k.ten, ngay: nrNgayVn_(k.ngay), lop: k.lop, soNgay: k.soNgay || '', soNgayDung: soNgay, bat: k.bat, conNgay: con,
      trangThai: !k.bat ? 'TAT' : con < 0 ? 'DA_THI' : con <= soNgay ? 'NUOC_RUT' : 'CHUA',
      canhBao: k.bat && con >= NR_TT_MIN_NGAY ? khoi.map(function (g) { return nrCanhBao_(k, g, rows, today); }) : [] };
  });
  var cd = {};
  ['CHO_NUOC_RUT', 'NUOC_RUT_SO_NGAY', 'THI_THU_SO_PHUT', 'THI_THU_CHUONG'].forEach(function (key) { cd[key] = str_(getSetting_(key)); });
  return { ds: ds, caiDat: cd, bat: nrOn_(), thanhTich: thanhTichOn_(), luyenTap: practiceOn_() };
}

/** Q9: nước rút theo lớp — số em đã làm thi thử tuần này, điểm TB theo tuần, 3 chương lớp yếu nhất, bảng em (điểm từng em chỉ thầy thấy). */
function apiAdminNuocRut_(req) {
  requireTeacher_(req);
  var now = Date.now(), today = dayOf_(now);
  var lops = [];
  activeStudents_().forEach(function (s) { var l = str_(s.lop); if (l && lops.indexOf(l) < 0) lops.push(l); });
  lops.sort(sortVi_);
  var lop = str_(req.lop) || '';
  var kys = nrKyDs_();
  var lopDs = lops.map(function (l) { var x = nrKyCua_(l, today, kys); return { lop: l, ky: x ? x.k.ten : '', con: x ? x.con : null }; });
  if (!lop) { var dang = lopDs.filter(function (x) { return x.ky; })[0]; lop = dang ? dang.lop : (lops[0] || ''); }
  var out = { lop: lop, lopDs: lopDs, bat: nrOn_() };
  var ky = lop ? nrKyCua_(lop, today, kys) : null;
  if (!ky) {
    var sap = kys.filter(function (k) { return k.bat && nrApLop_(k, lop) && k.ngay > today; }).sort(function (a, b) { return a.ngay < b.ngay ? -1 : 1; })[0];
    if (sap) out.sapToi = { ten: sap.ten, ngay: nrNgayVn_(sap.ngay), conNgay: nvDaysBetween_(today, sap.ngay), soNgay: sap.soNgay || nrSoNgayMacDinh_() };
    return out;
  }
  var khoi = studentGrade_(lop);
  out.ky = { id: ky.k.id, ten: ky.k.ten, ngay: nrNgayVn_(ky.k.ngay), conNgay: ky.con, soNgay: ky.soNgay };
  out.phut = nrPhut_();
  var tts = nrTTKy_(nrTTRows_(), ky.k, khoi);
  var tuanNay = xpWeek_(now);
  var ttNay = tts.filter(function (r) { return r.tuan === tuanNay; })[0] || tts[tts.length - 1] || null;
  var hs = activeStudents_().filter(function (s) { return str_(s.lop) === lop; });
  var ids = {};
  hs.forEach(function (s) { ids[s.id] = 1; });
  var ttIds = {};
  tts.forEach(function (r) { ttIds[r.id] = 1; });
  var byHs = {};
  readTable_('KetQuaLuyenTap').forEach(function (r) {
    if (ids[str_(r.studentId)] && ttIds[str_(r.examId)]) (byHs[str_(r.studentId)] = byHs[str_(r.studentId)] || []).push(r);
  });
  var tt = {};
  readTable_('ThanhTich').forEach(function (r) { if (ids[str_(r.studentId)]) tt[str_(r.studentId)] = r; });
  var chs = nrChuongDs_(khoi);
  var chTong = chs.map(function (c) { return { ten: c.ten, goc: c.goc, tong: 0, so: 0, doEm: 0 }; });
  var cot = tts.map(function () { return []; });
  var ds = hs.map(function (s) {
    var dau = nrLuotDau_(byHs[s.id] || []);
    var diem = tts.map(function (r, i) { var x = dau[r.id]; var d = x ? round2_(num_(x.diem)) : null; if (d != null) cot[i].push(d); return d; });
    var ghiChu = tts.map(function (r) { var x = dau[r.id] || (byHs[s.id] || []).filter(function (y) { return str_(y.examId) === r.id; })[0]; return x ? str_(x.ghiChu) : ''; }); // nộp muộn, rời trang (soát G-8, G-11)
    var co = diem.filter(function (d) { return d != null; });
    var ba = co.slice(-3);
    var h = hhParse_(tt[s.id] && tt[s.id].huyHieu);
    var yeu = [];
    chs.forEach(function (c, i) {
      var m = nrMau_(h.ch[c.ten]);
      if (m.n) { chTong[i].tong += hhTiLeCh_(h.ch[c.ten], true); chTong[i].so++; }
      if (m.mau === 'do') { chTong[i].doEm++; yeu.push(c.ten); }
    });
    var lamNay = ttNay ? diem[tts.indexOf(ttNay)] != null : false;
    var tut = ba.length === 3 && ba[2] < ba[1] - 1e-9 && ba[1] < ba[0] - 1e-9;
    return { id: s.id, hoTen: s.hoTen, diem: diem, ghiChu: ghiChu, ba: ba, lamNay: lamNay, tut2: tut, chuaLam: !!ttNay && !lamNay, chuongDo: yeu.length };
  }).sort(function (a, b) { return ((b.chuaLam || b.tut2 ? 1 : 0) - (a.chuaLam || a.tut2 ? 1 : 0)) || sortVi_(a.hoTen, b.hoTen); });
  out.deTuan = tts.map(function (r, i) { return { id: r.id, so: i + 1, tuan: nrNgayVn_(r.tuan), tb: cot[i].length ? round2_(avg_(cot[i])) : null, soLam: cot[i].length, soCau: nrQidsTT_(r).length }; });
  out.siSo = hs.length;
  out.deNay = ttNay ? { id: ttNay.id, so: tts.indexOf(ttNay) + 1, soLam: cot[tts.indexOf(ttNay)].length } : null;
  out.chuongYeu = chTong.filter(function (c) { return c.so; }).map(function (c) { return { ten: c.ten, goc: c.goc, tb: Math.floor(c.tong / c.so), doEm: c.doEm, coDuLieu: c.so, soEm: hs.length }; })
    .sort(function (a, b) { return (a.tb - b.tb) || (b.doEm - a.doEm) || sortVi_(a.goc, b.goc); }).slice(0, 3);
  out.hocSinh = ds;
  return out;
}

/** Xem đề thi thử: câu theo phần (chương, bài, mức, đầu nội dung), số bài đã nộp. */
function apiAdminThiThuXem_(req) {
  requireTeacher_(req);
  var rows = nrTTRows_().sort(function (a, b) { return (b.tuan < a.tuan ? -1 : b.tuan > a.tuan ? 1 : 0) || (a.khoi - b.khoi); });
  var id = str_(req.id);
  var r = id ? rows.filter(function (x) { return x.id === id; })[0] : rows[0];
  var lop = str_(req.lop), now = Date.now();
  var soCua = function (x) { return nrTTSo_(rows, x, nrKyDanhSo_(x, studentGrade_(lop) === x.khoi ? lop : '', now)); }; // cùng số tuần với trang Nước rút của lớp
  var out = { ds: rows.map(function (x) { return { id: x.id, tuan: nrNgayVn_(x.tuan), khoi: x.khoi, so: soCua(x) }; }) };
  if (!r) return out;
  var soBai = readTable_('KetQuaLuyenTap').filter(function (x) { return str_(x.examId) === r.id; }).length;
  var map = practiceQuestions_(nrQidsTT_(r));
  var pool = poolIndex_();
  var cau = [];
  ['TN', 'DS', 'TL'].forEach(function (t, pi) {
    r.qids[t].forEach(function (m, i) {
      var q = map[m] || {}, x = pool.byMa && pool.byMa[m] || {};
      cau.push({ ma: m, phan: pi + 1, stt: i + 1, loai: t, chuong: hhTenChuong_(q.chuong || x.chuong), bai: str_(q.bai || x.bai), mucDo: str_(q.mucDo || x.mucDo),
        noiDung: String(q.noiDung || '').replace(/\s+/g, ' ').slice(0, 160), con: !!map[m] });
    });
  });
  out.de = { id: r.id, tuan: nrNgayVn_(r.tuan), khoi: r.khoi, so: soCua(r), taoLuc: r.taoLuc, thieu: r.thieu, soBai: soBai, boDuoc: !soBai, cau: cau, boCau: r.boCau.length };
  return out;
}

/** Thầy bỏ một câu của đề thi thử (trước khi có em làm): máy thay câu khác cùng phần, ưu tiên cùng chương. */
function apiAdminThiThuBoCau_(req) {
  requireTeacher_(req);
  var id = str_(req.id), ma = str_(req.ma);
  return withLock_(function () {
    var rows = nrTTRows_(true), r = rows.filter(function (x) { return x.id === id; })[0];
    if (!r) throw new Error('Không tìm thấy đề thi thử này.');
    if (readTable_('KetQuaLuyenTap', { fresh: true }).some(function (x) { return str_(x.examId) === id; })) throw new Error('Đã có em làm đề này, không bỏ câu được nữa.');
    var t = ['TN', 'DS', 'TL'].filter(function (k) { return r.qids[k].indexOf(ma) >= 0; })[0];
    if (!t) throw new Error('Câu này không có trong đề.');
    var chs = nrChuongDs_(r.khoi), dung = nrDaDung_(rows, r.khoi, id, r.tuan);
    nrQidsTT_(r).concat(r.boCau, [ma]).forEach(function (m) { dung[m] = 1; });
    var ten = '';
    chs.forEach(function (c) { c.rows.forEach(function (x) { if (x.maKho === ma) ten = c.ten; }); });
    var cung = chs.filter(function (c) { return c.ten === ten; });
    var pick = function (list) { var a = []; list.forEach(function (c) { c.rows.forEach(function (x) { if (x.loai === t && !dung[x.maKho]) a.push(x.maKho); }); }); return shuffle_(a)[0] || ''; };
    var moi = pick(cung) || pick(chs);
    var i = r.qids[t].indexOf(ma);
    if (moi) r.qids[t][i] = moi; else { r.qids[t].splice(i, 1); r.thieu[t] = (num_(r.thieu[t]) || 0) + 1; }
    r.boCau.push(ma);
    updateRow_('ThiThu', r._row, { qids: JSON.stringify(r.qids), thieu: JSON.stringify(r.thieu), boCau: JSON.stringify(r.boCau) }, 'id', id);
    return { thay: moi, thieu: r.thieu };
  });
}

/* =====================================================================
 *  PHA 19 — THỬ THÁCH THÁNG VÀ THỬ THÁCH LỚP
 *  Tháng: đếm ô "h" của lichHoc (Pha 12), 3 mốc, tem tháng. Lớp: giáo viên mở (trang ThuThach), mỗi em chỉ ghi phần góp
 *  ở dòng ThanhTich của mình; tổng lớp cộng lúc đọc nên hai em nộp cùng lúc không mất số.
 * ===================================================================== */
var TC_LOAI = { SUA: 'câu sửa', BAI: 'bài nghiêm túc', NGAY: 'ngày học' };
var TC_HE_SO = { SUA: 1.5, BAI: 1.5, NGAY: 2.5 }; // mốc gợi ý = hệ số × sĩ số × số tuần
var TC_XP_THANG = [20, 30, 50];
var TC_TRAN = 4;          // một em góp tối đa 4 lần phần trung bình
var TC_NHAN_NGAY = 14;    // nhận thưởng tới hết 14 ngày sau ngày lớp đạt
var TC_HIEN_DAT = 3;      // hết hạn rồi thì trang chủ còn báo "đã đạt" thêm 3 ngày
var TC_NGAY_MIN = 7, TC_NGAY_MAX = 31, TC_MUC_MIN = 10, TC_MUC_MAX = 5000, TC_HUA_MAX = 120;
var TC_GIU = 6;           // giữ phần góp / đã nhận của 6 thử thách gần nhất
var TC_OFF = 'Mục Thử thách đang tắt.';

function tcOn_() {
  if (!thanhTichOn_()) return false;
  var v = str_(getSetting_('CHO_THU_THACH'));
  return v === '' || yes_(v);
}
function tcXpLop_() { return nhacSo_('THU_THACH_XP_LOP', 50, 0, 200); }

/** { th: { "2027-01": số mốc đã nhận 0–3 }, tem: ["2026-12"], gop: { id: [tuần 1, tuần 2…] }, nhan: [id] } */
function tcParse_(v) {
  var o = parseJson_(v, null);
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  var obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  var out = { th: {}, tem: [], gop: {}, nhan: [], xem: {} };
  Object.keys(obj(o.th)).forEach(function (k) { if (/^\d{4}-\d{2}$/.test(k)) out.th[k] = Math.max(0, Math.min(3, Math.floor(num_(o.th[k]) || 0))); });
  (Array.isArray(o.tem) ? o.tem : []).forEach(function (k) { if (/^\d{4}-\d{2}$/.test(str_(k)) && out.tem.indexOf(str_(k)) < 0) out.tem.push(str_(k)); });
  Object.keys(obj(o.gop)).forEach(function (k) {
    if (Array.isArray(o.gop[k])) out.gop[k] = o.gop[k].slice(0, 5).map(function (x) { return Math.max(0, Math.floor(num_(x) || 0)); });
  });
  (Array.isArray(o.nhan) ? o.nhan : []).forEach(function (k) { if (str_(k) && out.nhan.indexOf(str_(k)) < 0) out.nhan.push(str_(k)); });
  Object.keys(obj(o.xem)).forEach(function (k) { out.xem[k] = num_(o.xem[k]) >= 2 ? 2 : 1; });
  return out;
}
function tcGon_(t) {
  Object.keys(t.th).sort().slice(0, -3).forEach(function (k) { delete t.th[k]; });
  Object.keys(t.gop).slice(0, -TC_GIU).forEach(function (k) { delete t.gop[k]; });
  t.nhan = t.nhan.slice(-TC_GIU);
  Object.keys(t.xem).slice(0, -TC_GIU).forEach(function (k) { delete t.xem[k]; });
}
function tcCong_(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }
function tcNgayTrongThang_(th) { var p = th.split('-').map(Number); return new Date(Date.UTC(p[0], p[1], 0)).getUTCDate(); }

/** Mục tiêu của tháng "yyyy-MM": { th, soNgay, nghi, muc, moc:[3] }; tháng gần như nghỉ hết thì muc = 0. */
function tcThangLuat_(th) {
  var n = tcNgayTrongThang_(th), nghi = chuoiNghi_(), k = 0;
  for (var i = 1; i <= n; i++) if (nghi[th + '-' + ('0' + i).slice(-2)]) k++;
  var muc = Math.min(nhacSo_('THU_THACH_NGAY', 21, 3, 31), Math.ceil(0.75 * (n - k) - 1e-9));
  if (muc < 3) return { th: th, soNgay: n, nghi: k, muc: 0, moc: [] };
  return { th: th, soNgay: n, nghi: k, muc: muc, moc: [Math.ceil(muc / 3), Math.ceil(2 * muc / 3), muc], giam: muc < nhacSo_('THU_THACH_NGAY', 21, 3, 31) ? 1 : 0 };
}
function tcNgayHoc_(lich, th) { return Object.keys(lich || {}).filter(function (d) { return lich[d] === 'h' && d.slice(0, 7) === th; }).length; }
/** Nhận các mốc đã đủ của một tháng (trong khóa); trả danh sách mốc vừa nhận. */
function tcMocThang_(s, th, l, thuong) {
  var ngay = tcNgayHoc_(s.ch.lich, th), moi = [];
  for (var i = s.tt.th[th] || 0; i < l.moc.length && ngay >= l.moc[i]; i++) {
    s.tt.th[th] = i + 1; moi.push(l.moc[i]); s.ttDoi = true;
    tcCongXp_(s, TC_XP_THANG[i]);
    thuong.push({ ma: 'THANG_MOC', xp: TC_XP_THANG[i], nguon: 'THANG:' + th + ':' + (i + 1), ghiChu: l.moc[i] + ' ngày học trong tháng' });
  }
  if (s.tt.th[th] === 3 && s.tt.tem.indexOf(th) < 0) s.tt.tem.push(th);
  return moi;
}
/** Trạng thái tháng này của em: ngày học, mốc kế tiếp, còn mấy ngày. */
function tcThang_(s, now, luat) {
  var today = dayOf_(now), th = today.slice(0, 7), l = luat || tcThangLuat_(th);
  var ngay = tcNgayHoc_(s.ch && s.ch.lich, th), nhan = s.tt.th[th] || 0;
  var ke = nhan >= 3 ? 0 : l.moc.filter(function (m) { return m > ngay; })[0] || 0; // đã nhận đủ thì thầy tăng mục tiêu cũng không đòi thêm
  var nghi = chuoiNghi_(), con = 0;
  for (var d = +today.slice(8); d <= l.soNgay; d++) { var x = th + '-' + ('0' + d).slice(-2); if (!nghi[x] && !(x === today && s.ch.lich[x] === 'h')) con++; }
  return { th: th, ngay: ngay, muc: l.muc, moc: l.moc, xp: TC_XP_THANG.slice(), nhan: nhan, ke: ke, con: con, nghi: l.nghi, giam: l.giam || 0, tem: s.tt.tem.indexOf(th) >= 0 ? 1 : 0 };
}

/** Các thử thách lớp (bỏ dòng hỏng), mới nhất trước. */
function tcDs_(fresh) {
  return readTable_('ThuThach', fresh ? { fresh: true } : null).map(function (r) {
    var muc = Math.floor(num_(r.muc)), ss = Math.max(1, Math.floor(num_(r.siSo)) || 1);
    return { id: str_(r.id), lop: str_(r.lop), loai: str_(r.loai).toUpperCase(), muc: muc, tu: chuoiNgay_(r.tu), den: chuoiNgay_(r.den), siSo: ss,
      loiHua: str_(r.loiHua), tt: str_(r.trangThai).toUpperCase() || 'MO', dat: chuoiNgay_(str_(r.datLuc).replace(/^(\d{4}-\d{2}-\d{2})[T ].*$/, '$1')), taoLuc: str_(r.taoLuc), _row: r._row,
      toiDa: Math.ceil(TC_TRAN * muc / ss - 1e-9), toiThieu: Math.max(1, Math.ceil(muc / ss / 2 - 1e-9)) };
  }).filter(function (t) { return t.id && t.lop && TC_LOAI[t.loai] && t.muc > 0 && t.tu && t.den && ['MO', 'DAT', 'HET', 'HUY'].indexOf(t.tt) >= 0; }).reverse();
}
/** MO quá hạn thì coi là HET (không cần ai ghi). */
function tcTT_(t, today) { return t.tt === 'MO' && t.den < today ? 'HET' : t.tt; }
/** Còn đếm phần góp: đang mở, hoặc đã đạt nhưng chưa hết hạn (để em góp chưa đủ kịp nhận). */
function tcSong_(t, today) { return (t.tt === 'MO' || t.tt === 'DAT') && t.tu <= today && t.den >= today; }

/** Tổng của lớp: { tong, soBan, siSo, du, em: { sid: số đã góp } }. s + sid: dùng trạng thái đang tính của chính em. */
function tcTong_(t, sid, s) {
  var row = {}, out = { tong: 0, soBan: 0, siSo: 0, du: 0, em: {} };
  readTable_('ThanhTich').forEach(function (r) { if (str_(r.studentId)) row[str_(r.studentId)] = r; });
  activeStudents_().forEach(function (h) {
    if (str_(h.lop) !== t.lop) return;
    out.siSo++;
    var g = h.id === sid && s ? s.tt.gop[t.id] : row[h.id] && str_(row[h.id].thuThach) ? tcParse_(row[h.id].thuThach).gop[t.id] : null;
    var n = tcCong_(g);
    out.em[h.id] = n;
    if (!n) return;
    out.soBan++; out.tong += Math.min(n, t.toiDa);
    if (n >= t.toiThieu) out.du++;
  });
  return out;
}
/** Tổng chạm mốc thì ghi DAT (gọi trong khóa). */
function tcChotDat_(t, tong, now) {
  var today = dayOf_(now);
  if (t.tt !== 'MO' || t.den < today || tong < t.muc) return false;
  updateRow_('ThuThach', t._row, { trangThai: 'DAT', datLuc: fmtDateTime_(new Date(now)) }, 'id', t.id);
  t.tt = 'DAT'; t.dat = today;
  return true;
}
function tcHanNhan_(t) { return t.dat ? nvAddDays_(t.dat, TC_NHAN_NGAY) : ''; }
/** Em được nhận thưởng của thử thách này ngay bây giờ? */
function tcDuocNhan_(t, s, today) {
  return t.tt === 'DAT' && t.dat && today <= tcHanNhan_(t) && s.tt.nhan.indexOf(t.id) < 0 && tcCong_(s.tt.gop[t.id]) >= t.toiThieu;
}
function tcCongXp_(s, xp) { // ngoài trần ngày như XP nhiệm vụ
  if (!(xp > 0)) return;
  s.xp += xp; s.xpNgay += xp; s.xpTuan += xp; s.dem._nvxp = (num_(s.dem._nvxp) || 0) + xp;
}
function tcNhanLop_(t, s) {
  var xp = tcXpLop_();
  s.tt.nhan.push(t.id); s.ttDoi = true;
  tcCongXp_(s, xp);
  return { ma: 'THU_THACH', xp: xp, nguon: 'TC:' + t.id, ghiChu: 'lớp đạt ' + t.muc + ' ' + TC_LOAI[t.loai] };
}
function tcLog_(sid, x, now) { return { luc: fmtDateTime_(new Date(now)), studentId: sid, ma: x.ma, nguon: x.nguon, xp: x.xp, ghiChu: x.ghiChu }; }
/** Phần cho học sinh: tổng chung, số bạn đã góp, phần của em. Không có tên hay số của bạn khác. */
function tcView_(t, x, s, now) {
  var today = dayOf_(now), cua = tcCong_(s.tt.gop[t.id]);
  return { id: t.id, lop: t.lop, loai: t.loai, muc: t.muc, tong: x.tong, soBan: x.soBan, siSo: x.siSo, cuaEm: cua, toiThieu: t.toiThieu, toiDa: t.toiDa,
    tu: t.tu, den: t.den, con: Math.max(0, nvDaysBetween_(today, t.den)), loiHua: t.loiHua, tt: tcTT_(t, today), dat: t.tt === 'DAT' ? t.dat : '',
    han: t.tt === 'DAT' ? tcHanNhan_(t) < t.den ? tcHanNhan_(t) : t.den : '', conHan: t.tt === 'DAT' && t.den >= today && tcHanNhan_(t) >= today ? 1 : 0, daNhan: s.tt.nhan.indexOf(t.id) >= 0 ? 1 : 0, daXem: s.tt.xem[t.id] || 0, xp: tcXpLop_() };
}

/** Trong xpAward_ (đã giữ khóa): mốc tháng khi có ngày học mới, góp cho thử thách lớp, nhận thưởng. */
function tcDem_(st, s, passed, opts, chRes, now, dup) {
  if (!tcOn_()) return null;
  var ngayMoi = !!(chRes && chRes.moi);
  var sua = (passed || []).filter(function (e) { return e.ma === 'KHAC_PHUC'; }).length;
  var them = {
    SUA: opts.tcNhanh ? 0 : sua,
    BAI: opts.hoc && !dup && (passed || []).some(function (e) { return e.ma === 'NOP' || e.ma === 'LUYEN'; }) ? 1 : 0,
    NGAY: ngayMoi ? 1 : 0
  };
  if (!sua && !them.BAI && !them.NGAY) return null;
  var out = { doi: false, thuong: [], view: null }, view = {}, today = dayOf_(now), th = today.slice(0, 7);
  if (ngayMoi) {
    // tháng trước: thầy hạ mục tiêu sau ngày học cuối của em thì bù ở đây (chỉ tháng em đã có mốc; lichHoc giữ 42 ngày)
    var truoc = nvAddDays_(th + '-01', -1).slice(0, 7);
    if (s.tt.th[truoc] && s.tt.th[truoc] < 3) tcMocThang_(s, truoc, tcThangLuat_(truoc), out.thuong);
    var l = tcThangLuat_(th), moi = tcMocThang_(s, th, l, out.thuong);
    if (l.muc) { view.thang = tcThang_(s, now, l); view.thang.moi = moi; }
  }
  var lop = str_(st.lop);
  // phần lớp lỗi (Sheets bận, dòng bị xóa tay) không kéo theo mốc tháng; lớp chưa kịp chốt DAT thì trang chủ chốt sau
  try { tcDs_().filter(function (t) { return t.lop === lop && tcSong_(t, today); }).forEach(function (t) {
    var n = them[t.loai];
    if (!n && t.loai === 'SUA' && sua && t.tt === 'MO') view.nhanh = { so: sua, phut: opts.tcNhanh };
    if (!n) return;
    var g = s.tt.gop[t.id] || [], w = Math.min(4, Math.floor(nvDaysBetween_(t.tu, today) / 7));
    while (g.length <= w) g.push(0);
    g[w] += n;
    s.tt.gop[t.id] = g; s.ttDoi = true;
    var x = tcTong_(t, st.id, s), datMoi = tcChotDat_(t, x.tong, now), nhan = 0, vua = 0;
    if (tcDuocNhan_(t, s, today)) { var e = tcNhanLop_(t, s); if (e.xp) out.thuong.push(e); nhan = e.xp; vua = 1; }
    if (view.lop && !datMoi && !vua) return; // hai thử thách cùng đếm (cũ đã đạt, mới mở): báo cái mới nhất
    view.lop = tcView_(t, x, s, now); view.lop.them = n; view.lop.datMoi = datMoi ? 1 : 0; view.lop.nhan = nhan;
  }); } catch (eL) { console.error('thử thách lớp: ' + (eL && eL.message)); }
  if (s.ttDoi) { tcGon_(s.tt); out.doi = true; }
  if (view.thang || view.lop || view.nhanh) out.view = view;
  return out;
}

/** Trang chủ (xpMe.tt): { thang, lop, moiNhan } — nhận thưởng khi lớp đã đạt mốc lúc em không ở trên web. */
function tcTrangChu_(st, now) {
  if (!tcOn_()) return null;
  var today = dayOf_(now), s = xpState_(xpRowOf_(st.id), now), lop = str_(st.lop), ds = tcDs_();
  var out = { thang: tcThang_(s, now), lop: null };
  if (!out.thang.muc) out.thang = null;
  var cua = ds.filter(function (t) { return t.lop === lop && tcSong_(t, today); });
  // em bị khóa / chuyển lớp quay lại làm tổng chạm mốc mà chưa ai nộp thêm bài
  var tongs = {};
  cua.forEach(function (t) { tongs[t.id] = tcTong_(t, st.id, s); });
  var canChot = cua.some(function (t) { return t.tt === 'MO' && tongs[t.id].tong >= t.muc; });
  if (canChot || ds.some(function (t) { return tcDuocNhan_(t, s, today); })) {
    var got = null;
    try { got = withLock_(function () {
      var row = xpRowOf_(st.id, true), s1 = xpState_(row, now), nhan = [], logs = [];
      tcDs_(true).forEach(function (t) {
        if (t.tt === 'MO' && t.lop === lop && tcSong_(t, today)) tcChotDat_(t, tcTong_(t, st.id, s1).tong, now);
        if (!tcDuocNhan_(t, s1, today)) return;
        var e = tcNhanLop_(t, s1);
        nhan.push({ id: t.id, xp: e.xp }); if (e.xp) logs.push(tcLog_(st.id, e, now));
      });
      if (!nhan.length) return { s: s1, nhan: nhan };
      tcGon_(s1.tt);
      try { tcHuyHieuLop_(s1, now); } catch (eH) { /* huy hiệu mở ở bài nộp kế tiếp */ }
      xpSave_(st.id, row, s1, now);
      if (logs.length) appendRows_('NhatKyXP', logs);
      return { s: s1, nhan: nhan };
    }, 3000); } catch (eK) { /* khóa bận: vẫn trả tiến độ, lần mở sau nhận */ }
    if (got) { s = got.s; ds = tcDs_(); if (got.nhan.length) {
      out.moiNhan = got.nhan[0];
      // nhận hai thử thách cùng lúc: cái còn lại kèm lời hứa để khung chúc mừng báo đủ
      if (got.nhan.length > 1) out.moiNhan.khac = got.nhan.slice(1).map(function (n) { var t = ds.filter(function (x) { return x.id === n.id; })[0]; return t ? { lop: t.lop, loai: t.loai, muc: t.muc, loiHua: t.loiHua, xp: n.xp } : null; }).filter(Boolean);
    } }
  }
  // thử thách mới nhất của lớp (cũ đã đạt không hiện lại khi cái mới hết hạn); vừa nhận thưởng thì báo cái đó trước
  var nhanNay = out.moiNhan ? ds.filter(function (t) { return t.id === out.moiNhan.id; })[0] : null;
  var cuoi = ds.filter(function (t) { return t.lop === lop && t.tt !== 'HUY'; })[0];
  var t0 = nhanNay || (cuoi && (tcSong_(cuoi, today) || (cuoi.tt === 'DAT' && cuoi.dat && today <= nvAddDays_(cuoi.den, TC_HIEN_DAT))) ? cuoi : null);
  if (t0) out.lop = tcView_(t0, tongs[t0.id] || tcTong_(t0, st.id, s), s, now);
  return out;
}
/** Huy hiệu "Một phần của lớp" khi nhận thưởng ở trang chủ. */
function tcHuyHieuLop_(s, now) {
  var h = s.hh;
  h.dem.ttLop = Math.max(num_(h.dem.ttLop) || 0, s.tt.nhan.length);
  s.hhDoi = true;
  if (h.co.ttLop || !hhInfo_('ttLop')) return;
  h.co.ttLop = dayOf_(now);
  if (h.moi.indexOf('ttLop') < 0) h.moi = h.moi.concat(['ttLop']).slice(-HH_MOI_MAX);
}

/** Trang Thành tích → Thử thách: lịch tháng, tem, thử thách lớp đang mở và lần gần nhất đã xong. */
function apiThuThach_(req) {
  var st = requireStudent_(req);
  if (!tcOn_()) throw new Error(TC_OFF);
  var now = Date.now(), today = dayOf_(now);
  var home = tcTrangChu_(st, now);
  var s = xpState_(xpRowOf_(st.id, !!home.moiNhan), now), nghi = chuoiNghi_(), th = today.slice(0, 7), lich = [];
  for (var i = 1, n = tcNgayTrongThang_(th); i <= n; i++) {
    var d = th + '-' + ('0' + i).slice(-2);
    lich.push({ ngay: d, loai: s.ch.lich[d] || (nghi[d] ? 'n' : '') });
  }
  var ds = tcDs_().filter(function (t) { return t.lop === str_(st.lop) && t.tt !== 'HUY'; });
  var dang = ds[0] && tcSong_(ds[0], today) ? ds[0] : null, xong = (dang ? ds[1] : ds[0]) || null;
  var v = function (t) { return t ? tcView_(t, tcTong_(t, st.id, s), s, now) : null; };
  var thT = nvAddDays_(th + '-01', -1).slice(0, 7), ngayT = tcNgayHoc_(s.ch.lich, thT);
  return { homNay: today, thang: home.thang, thangTruoc: ngayT ? { th: thT, ngay: ngayT, nhan: s.tt.th[thT] || 0 } : null, lich: lich, tem: s.tt.tem.slice(), lop: v(dang), truoc: v(xong), moiNhan: home.moiNhan || null };
}

/** Em đã xem khung chúc mừng của thử thách này (1 = lúc chưa nhận thưởng, 2 = đã nhận): máy khác không hiện lại. */
function apiThuThachXem_(req) {
  var st = requireStudent_(req), id = str_(req.id);
  if (!tcOn_()) throw new Error(TC_OFF);
  if (!tcDs_().some(function (t) { return t.id === id && t.tt === 'DAT'; })) return false;
  return withLock_(function () {
    var now = Date.now(), row = xpRowOf_(st.id, true), s = xpState_(row, now), muc = s.tt.nhan.indexOf(id) >= 0 ? 2 : 1;
    if (!row || (s.tt.xem[id] || 0) >= muc) return true; // em chưa có hàng thành tích thì không tạo hàng chỉ để ghi dấu này
    s.tt.xem[id] = muc; s.ttDoi = true; tcGon_(s.tt);
    xpSave_(st.id, row, s, now);
    return true;
  });
}

/* =====================================================================
 *  PHA 23 — CUỐN LỊCH CỦA EM (docs/spec/pha-23-cuon-lich.md)
 *  Ngày học vẫn do Pha 12 quyết định; ở đây chỉ nhớ lâu hơn (ThanhTich.thangHoc) và giữ phần trang trí, ghi chú (CuonLich).
 * ===================================================================== */
var CL_TRANH = ['dem', 'bien', 'lab', 'doi', 'hoa', 'cucquang']; // 3 tranh đầu có sẵn; tranh 4, 5, 6 mở ở mốc 1, 2, 3 của một tháng
var CL_GIAY = ['oly', 'kem', 'hong', 'bacha', 'troi', 'dem'], CL_MAU = ['luc', 'lam', 'cam', 'tim'];
var CL_DAU = ['khoanh', 'to', 'gach', 'lua'], CL_CHU = ['phich', 'but', 'viet', 'tron'];
var CL_NHAN = ['nguyentu', 'namcham', 'nhietke', 'bongden', 'tenlua', 'loxo', 'hanhtinh', 'binhcau', 'lua', 'set', 'khicau', 'song', 'meo', 'sao', 'tim', 'congthuc', 'trasua', 'maytinh', 'colen', 'dinh'];
var CL_TANG = 4;         // nhãn tặng lúc đầu
var CL_NHAN_TO = 40;     // nhãn tối đa mỗi tờ
var CL_GHI_DAI = 24;
var CL_GIU_THANG = 14;   // trang trí, ghi chú cũ hơn thì bỏ (ô Sheet tối đa 50.000 ký tự)

function clThangCong_(th, n) { var p = th.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1 + n, 1)).toISOString().slice(0, 7); }
function clBit_(n) { var c = 0; for (n = n >>> 0; n; n = n >>> 1) c += n & 1; return c; }

/** { th: { "2026-12": số nguyên, bit 0 = ngày 1 }, mo: bậc tranh cao nhất đã mở 0–3 } */
function clParse_(v, ch) {
  var o = parseJson_(v, null), out = { th: {}, mo: 0 };
  if (o && typeof o === 'object' && !Array.isArray(o)) {
    Object.keys(o).forEach(function (k) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) return;
      var n = num_(o[k]);
      if (n > 0 && n < 2147483648) out.th[k] = Math.floor(n);
    });
    out.mo = Math.max(0, Math.min(3, Math.floor(num_(o.mo) || 0)));
  }
  Object.keys(ch && ch.lich || {}).forEach(function (d) {
    if (ch.lich[d] === 'h') out.th[d.slice(0, 7)] = (out.th[d.slice(0, 7)] || 0) | (1 << (+d.slice(8) - 1));
  });
  return out;
}
function clGon_(c) {
  var o = {};
  Object.keys(c.th).sort().forEach(function (k) { o[k] = c.th[k]; });
  o.mo = c.mo;
  return JSON.stringify(o);
}
/** Bậc tranh: mốc cao nhất em đạt trong một tháng bất kỳ; đã mở thì giữ (thầy đổi mục tiêu, ngày nghỉ cũng không khóa lại). */
function clBac_(s) {
  var mo = s.cl.mo;
  if (s.tt.tem.length) mo = 3;
  Object.keys(s.tt.th).forEach(function (k) { mo = Math.max(mo, s.tt.th[k]); });
  Object.keys(s.cl.th).forEach(function (th) {
    if (mo >= 3) return;
    var n = clBit_(s.cl.th[th]);
    mo = Math.max(mo, tcThangLuat_(th).moc.filter(function (m) { return n >= m; }).length);
  });
  return mo;
}
/** Trong xpAward_ (đang giữ khóa), ngay sau khi có ngày học mới. */
function clHoc_(s, now) {
  var today = dayOf_(now), th = today.slice(0, 7);
  s.cl.th[th] = (s.cl.th[th] || 0) | (1 << (+today.slice(8) - 1));
  s.cl.mo = clBac_(s);
  s.clDoi = true;
}

function clNhan_(a) {
  if (!Array.isArray(a) || CL_NHAN.indexOf(str_(a[0])) < 0) return null;
  var so = function (v, min, max) { v = Number(v); return isFinite(v) ? Math.round(Math.max(min, Math.min(max, v)) * 10) / 10 : null; };
  var x = so(a[1], 0, 100), y = so(a[2], 0, 175), w = so(a[3], 6, 34), g = Number(a[4]);
  if (x === null || y === null || w === null) return null;
  return [str_(a[0]), x, y, w, isFinite(g) ? ((Math.round(g) % 360) + 360) % 360 : 0];
}
/** Một tờ lịch đã làm sạch: { t: tranh, g: giấy, m: mực, d: dấu, c: chữ, n: [[nhãn, x, y, cỡ, góc]] }. */
function clTo_(o, mo) {
  o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  var chon = function (v, ds) { return ds.indexOf(str_(v)) >= 0 ? str_(v) : ds[0]; };
  return { t: chon(o.t, CL_TRANH.slice(0, 3 + mo)), g: chon(o.g, CL_GIAY), m: chon(o.m, CL_MAU), d: chon(o.d, CL_DAU), c: chon(o.c, CL_CHU),
    n: (Array.isArray(o.n) ? o.n : []).slice(0, CL_NHAN_TO).map(clNhan_).filter(Boolean) };
}
/** Ghi chú một dòng, tối đa 24 ký tự, không cắt đôi biểu tượng. Dấu nối \u200d chỉ giữ khi đứng trước một biểu tượng (👨‍👩‍👧). */
function clGhi_(v) { return Array.from(str_(v).normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b\u200c\u200e\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, CL_GHI_DAI).join('').replace(/\u200d(?!\p{Extended_Pictographic})/gu, '').trim(); }
function clNgayDung_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && +d.slice(5, 7) >= 1 && +d.slice(5, 7) <= 12 && +d.slice(8) >= 1 && +d.slice(8) <= tcNgayTrongThang_(d.slice(0, 7)); }

/** Hàng CuonLich của em: { _row, to: {tháng: tờ}, ghi: {ngày: chữ} }. */
function clHang_(sid, mo) {
  var r = rowsWhere_('CuonLich', 'studentId', sid)[0], out = { _row: r ? r._row : 0, to: {}, ghi: {} };
  var obj = function (v) { v = parseJson_(v, null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  var to = obj(r && r.trangTri), ghi = obj(r && r.ghiChu);
  Object.keys(to).forEach(function (k) { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) out.to[k] = clTo_(to[k], mo); });
  Object.keys(ghi).forEach(function (k) { var g = clNgayDung_(k) ? clGhi_(ghi[k]) : ''; if (g) out.ghi[k] = g; });
  return out;
}
/** Các tờ của năm học: { dau, cuoi, sua: tháng xa nhất được trang trí }. Năm học tính từ tháng 7. */
function clKhoang_(st, s, h, now) {
  var nay = dayOf_(now).slice(0, 7), nam = +nay.slice(0, 4) - (+nay.slice(5) >= 7 ? 0 : 1), tu = nam + '-07', den = (nam + 1) + '-06';
  var co = Object.keys(s.cl.th).concat(Object.keys(h.to), Object.keys(h.ghi).map(function (d) { return d.slice(0, 7); }))
    .filter(function (k) { return k >= tu && k < nay; }).sort();
  var thi = nrKyDs_().filter(function (k) { return k.bat && nrApLop_(k, st.lop); }).map(function (k) { return k.ngay.slice(0, 7); })
    .filter(function (k) { return k >= nay && k <= den; }).sort();
  var cuoi = thi.pop() || '', het = (nam + 1) + '-05'; // kỳ thi giữa năm (thi học kỳ) không làm lịch dừng sớm
  if (cuoi < het) cuoi = het;
  if (cuoi < nay) cuoi = nay;
  var sau = clThangCong_(nay, 1);
  return { dau: co[0] || nay, cuoi: cuoi, sua: sau <= cuoi ? sau : nay };
}
/** Số nhãn em có và đang dán (chỉ tính các tờ của năm học này; tờ năm trước không giữ nhãn của em). */
function clDem_(s, h, k) {
  var tong = CL_TANG, dan = 0;
  Object.keys(s.cl.th).forEach(function (th) { tong += clBit_(s.cl.th[th]); });
  Object.keys(h.to).forEach(function (th) { if (th >= k.dau && th <= k.sua) dan += h.to[th].n.length; });
  return { tong: tong, dan: dan };
}
/** Hạn nộp đề của em và ngày thi (chỉ đề em xem được). Đóng đúng 0 giờ thì hạn thật là hôm trước. */
function clHan_(st, k) {
  var out = [], trong = function (d) { return d.slice(0, 7) >= k.dau && d.slice(0, 7) <= k.cuoi; }, xong = null;
  readTable_('DeThi').forEach(function (e) {
    if (!examVisibleTo_(e, st)) return;
    var t = parseDate_(e.ketThuc);
    if (!t) return;
    var d = dayOf_(t.getTime() - 1);
    if (!trong(d) || (e.trangThai === 'DONG' && t.getTime() > Date.now())) return; // thầy đã đóng sớm: hạn cũ không còn đúng
    if (!xong) { xong = {}; rowsWhere_('KetQua', 'studentId', st.id).forEach(function (r) { xong[r.examId] = 1; }); }
    out.push({ ngay: d, loai: 'HAN', id: str_(e.id), ten: str_(e.tieuDe), xong: xong[e.id] ? 1 : 0, mo: examStatus_(e).open ? 1 : 0 });
  });
  nrKyDs_().forEach(function (x) { if (x.bat && nrApLop_(x, st.lop) && trong(x.ngay)) out.push({ ngay: x.ngay, loai: 'THI', ten: x.ten || 'Ngày thi', xong: 0, mo: 0 }); });
  return out.sort(function (a, b) { return a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : 0; });
}

/** Cả trang Lịch: ngày học, mốc tháng, trang trí, ghi chú, chuỗi, hạn đề, thử thách lớp (kèm nhận thưởng như trang Thử thách). */
function apiCuonLich_(req) {
  var st = requireStudent_(req);
  if (!thanhTichOn_()) throw new Error(XP_OFF);
  var now = Date.now(), tc = null;
  if (tcOn_()) { try { tc = apiThuThach_(req); } catch (eT) { try { console.error('cuonLich/thuThach: ' + (eT && eT.message)); } catch (x) { /* bỏ qua */ } } }
  var s = xpState_(xpRowOf_(st.id, !!(tc && tc.moiNhan)), now), mo = clBac_(s), h = clHang_(st.id, mo), k = clKhoang_(st, s, h, now), dem = clDem_(s, h, k);
  var nghi = chuoiNghi_(), stt = chuoiState_(s.ch, now), thang = {};
  for (var th = k.dau; th <= k.sua; th = clThangCong_(th, 1)) {
    var l = tcThangLuat_(th), o = { hoc: s.cl.th[th] || 0, the: 0, nghi: 0, muc: l.muc, moc: l.moc, giam: l.giam ? 1 : 0, nhan: s.tt.th[th] || 0, dat: s.tt.tem.indexOf(th) >= 0 || (l.muc > 0 && clBit_(s.cl.th[th] || 0) >= l.muc) ? 1 : 0 };
    for (var i = 1, n = tcNgayTrongThang_(th); i <= n; i++) {
      var d = th + '-' + ('0' + i).slice(-2);
      if (nghi[d]) o.nghi = o.nghi | (1 << (i - 1));
      if (s.ch.lich[d] === 't' || stt.ao.indexOf(d) >= 0) o.the = o.the | (1 << (i - 1));
    }
    thang[th] = o;
  }
  var han = [];
  try { han = clHan_(st, k); } catch (eH) { try { console.error('clHan_: ' + (eH && eH.message)); } catch (x) { /* bỏ qua */ } }
  var trongKhoang = function (o) { var r = {}; Object.keys(o).forEach(function (x) { if (x.slice(0, 7) >= k.dau && x.slice(0, 7) <= k.sua) r[x] = o[x]; }); return r; };
  return { homNay: dayOf_(now), dau: k.dau, cuoi: k.cuoi, sua: k.sua, thang: thang, mo: mo, tong: dem.tong, to: trongKhoang(h.to), ghi: trongKhoang(h.ghi), han: han,
    chuoi: chuoiView_(s.ch, now), xp: tcOn_() ? TC_XP_THANG.slice() : null, tt: tc ? { lop: tc.lop, truoc: tc.truoc, moiNhan: tc.moiNhan } : null };
}

/**
 * Lưu một tờ và / hoặc các ghi chú vừa đổi. req: { thang, to?, ghi?: { ngày: chữ; '' = xóa } }.
 * Chỉ ghi phần gửi lên, nên hai máy sửa hai tháng khác nhau không đè nhau. Dán quá số nhãn em có thì bỏ các nhãn dán sau cùng.
 */
function apiCuonLichLuu_(req) {
  var st = requireStudent_(req);
  if (!thanhTichOn_()) throw new Error(XP_OFF);
  var coTo = req.to && typeof req.to === 'object' && !Array.isArray(req.to), ghi = req.ghi && typeof req.ghi === 'object' && !Array.isArray(req.ghi) ? req.ghi : {};
  var th = str_(req.thang), ngays = Object.keys(ghi);
  if (ngays.length > 70) throw new Error('Quá nhiều ghi chú trong một lần lưu.');
  return withLock_(function () {
    var now = Date.now(), s = xpState_(xpRowOf_(st.id), now), mo = clBac_(s), h = clHang_(st.id, mo), k = clKhoang_(st, s, h, now), bo = 0;
    var trong = function (t) { return t >= k.dau && t <= k.sua; };
    if (coTo) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(th) || !trong(th)) throw new Error('Tờ lịch này chưa mở.');
      var to = clTo_(req.to, mo);
      delete h.to[th];
      var dem = clDem_(s, h, k), con = Math.max(0, dem.tong - dem.dan);
      bo = Math.max(0, to.n.length - con);
      to.n = to.n.slice(0, con);
      h.to[th] = to;
    }
    ngays.forEach(function (d) {
      if (!clNgayDung_(d) || !trong(d.slice(0, 7))) return;
      var g = clGhi_(ghi[d]);
      if (g) h.ghi[d] = g; else delete h.ghi[d];
    });
    if (coTo || ngays.length) {
      var cu = clThangCong_(dayOf_(now).slice(0, 7), -CL_GIU_THANG);
      [h.to, h.ghi].forEach(function (o) { Object.keys(o).forEach(function (x) { if (x.slice(0, 7) < cu) delete o[x]; }); });
      var obj = { studentId: st.id, trangTri: JSON.stringify(h.to), ghiChu: JSON.stringify(h.ghi), capNhat: fmtDateTime_(new Date(now)) };
      if (h._row) updateRow_('CuonLich', h._row, obj, 'studentId', st.id); else appendRows_('CuonLich', [obj]);
    }
    var out = { tong: clDem_(s, h, k).tong, boNhan: bo, ghi: {} };
    if (coTo) out.to = h.to[th];
    ngays.forEach(function (d) { out.ghi[d] = h.ghi[d] || ''; });
    return out;
  });
}

/* ---- Phần của giáo viên ---- */
function tcAdmin_(t, x, today) {
  return { id: t.id, lop: t.lop, loai: t.loai, muc: t.muc, tu: t.tu, den: t.den, siSoMo: t.siSo, siSo: x.siSo, loiHua: t.loiHua, tt: tcTT_(t, today), dat: t.dat,
    tong: x.tong, soBan: x.soBan, du: x.du, pct: Math.min(100, Math.floor(100 * x.tong / t.muc)), con: Math.max(0, nvDaysBetween_(today, t.den)), toiThieu: t.toiThieu, toiDa: t.toiDa };
}
function apiAdminThuThach_(req) {
  requireTeacher_(req);
  var now = Date.now(), today = dayOf_(now), th = today.slice(0, 7), luat = tcThangLuat_(th);
  var hs = activeStudents_(), tt = {};
  readTable_('ThanhTich').forEach(function (r) { if (str_(r.studentId)) tt[str_(r.studentId)] = r; });
  var ngay = function (id) { return tt[id] ? tcNgayHoc_(chuoiParse_(tt[id]).lich, th) : 0; };
  var ds = tcDs_();
  if (str_(req.id)) {
    var t = ds.filter(function (x) { return x.id === str_(req.id); })[0];
    if (!t) throw new Error('Không tìm thấy thử thách này.');
    var x = tcTong_(t), tuan = [], soTuan = Math.max(1, Math.min(5, Math.floor(nvDaysBetween_(t.tu, today < t.den ? today : t.den) / 7) + 1));
    for (var i = 0; i < soTuan; i++) tuan.push(0);
    var em = hs.filter(function (h) { return str_(h.lop) === t.lop; }).map(function (h) {
      var g = tt[h.id] ? tcParse_(tt[h.id].thuThach).gop[t.id] || [] : [], da = 0;
      g.forEach(function (n, i) { var c = Math.min(n, Math.max(0, t.toiDa - da)); da += n; if (i < tuan.length) tuan[i] += c; });
      return { id: h.id, hoTen: h.hoTen, gop: da, tinh: Math.min(da, t.toiDa), du: da >= t.toiThieu ? 1 : 0, ngay: ngay(h.id) };
    }).sort(function (a, b) { return (b.gop - a.gop) || sortVi_(a.hoTen, b.hoTen); });
    var o = tcAdmin_(t, x, today);
    if (o.tt === 'MO' && x.tong > 0) { // theo nhịp hiện tại
      var nhip = x.tong / (nvDaysBetween_(t.tu, today) + 1), can = Math.ceil((t.muc - x.tong) / nhip);
      o.duKien = nvDaysBetween_(today, t.den) >= can ? { ngay: nvAddDays_(today, can) } : { pct: Math.min(99, Math.floor(100 * (x.tong + nhip * nvDaysBetween_(today, t.den)) / t.muc)) };
    }
    return { tc: o, tuan: tuan, hocSinh: em, thang: { th: th, muc: luat.muc } };
  }
  var lops = {};
  hs.forEach(function (h) {
    var l = str_(h.lop); if (!l) return;
    var o = lops[l] = lops[l] || { lop: l, siSo: 0, moc: [0, 0, 0] }, n = ngay(h.id);
    o.siSo++;
    luat.moc.forEach(function (m, i) { if (n >= m) o.moc[i]++; });
  });
  var cd = {};
  ['CHO_THU_THACH', 'THU_THACH_NGAY', 'THU_THACH_XP_LOP'].forEach(function (k) { cd[k] = str_(getSetting_(k)); });
  return { bat: tcOn_(), thanhTich: thanhTichOn_(), suaTat: tcSuaTat_(), homNay: today, caiDat: cd, xp: tcXpLop_(), heSo: TC_HE_SO, tran: TC_TRAN,
    lops: Object.keys(lops).sort(sortVi_).map(function (l) { return lops[l]; }),
    ds: ds.filter(function (t) { return t.tt !== 'HUY'; }).slice(0, 40).map(function (t) {
      var x = tcTong_(t), o = tcAdmin_(t, x, today);
      if (o.tt === 'MO') o.gops = Object.keys(x.em).map(function (k) { return x.em[k]; }).filter(Boolean); // trang sửa mốc tính trước tổng mới
      return o;
    }),
    thang: { th: th, muc: luat.muc, moc: luat.moc, nghi: luat.nghi } };
}
/** Câu lên màu cần cả Sổ tay và Luyện tập; trả tên mục đang tắt ('' = dùng được). */
function tcSuaTat_() { return !notebookOn_() ? 'Sổ tay' : !practiceOn_() ? 'Luyện tập' : ''; }
/** Mở thử thách mới, hoặc sửa mốc / ngày / lời hứa của thử thách chưa đạt. */
function apiAdminThuThachLuu_(req) {
  requireTeacher_(req);
  if (!tcOn_()) throw new Error(TC_OFF);
  var k = req.tc || {}, now = Date.now(), today = dayOf_(now), id = str_(k.id);
  var loai = str_(k.loai).toUpperCase(), den = chuoiNgay_(k.den), hua = str_(k.loiHua).replace(/\s+/g, ' ').trim(), muc = /^\d+$/.test(str_(k.muc)) ? +str_(k.muc) : 0;
  if (!TC_LOAI[loai]) throw new Error('Chọn việc cả lớp cùng làm.');
  if (muc < TC_MUC_MIN || muc > TC_MUC_MAX) throw new Error('Mốc — ghi số nguyên từ ' + TC_MUC_MIN + ' đến ' + TC_MUC_MAX + '.');
  if (!den || chuoiNghiParse_(nrNgayVn_(den)).sai.length) throw new Error('Ngày kết thúc — ghi dạng 31/01/2027.');
  if (hua.length > TC_HUA_MAX) throw new Error('Lời hứa tối đa ' + TC_HUA_MAX + ' ký tự.');
  return withLock_(function () {
    var ds = tcDs_(true), cu = id ? ds.filter(function (t) { return t.id === id; })[0] : null;
    if (id && !cu) throw new Error('Không tìm thấy thử thách này.');
    if (loai === 'SUA' && !(cu && cu.loai === 'SUA') && tcSuaTat_()) throw new Error(tcSuaTat_() + ' đang tắt nên không đếm được câu sửa. Thầy bật ' + tcSuaTat_() + ' ở Cài đặt hoặc chọn việc khác.');
    if (cu && tcTT_(cu, today) !== 'MO') throw new Error('Thử thách này đã xong, không sửa được nữa.');
    var dai = nvDaysBetween_(cu ? cu.tu : today, den) + 1;
    if (den < today || dai < TC_NGAY_MIN || dai > TC_NGAY_MAX) throw new Error('Thử thách kéo dài từ ' + TC_NGAY_MIN + ' đến ' + TC_NGAY_MAX + ' ngày, tính cả ngày mở.');
    if (cu) {
      var x = tcTong_(cu);
      if (loai !== cu.loai && x.soBan) throw new Error('Đã có em góp nên không đổi loại được. Thầy kết thúc sớm rồi mở thử thách mới.');
      updateRow_('ThuThach', cu._row, { loai: loai, muc: muc, den: nrNgayVn_(den), loiHua: hua }, 'id', cu.id);
      var t1 = tcDs_(true).filter(function (t) { return t.id === cu.id; })[0];
      return { id: cu.id, dat: tcChotDat_(t1, tcTong_(t1).tong, now) }; // hạ mốc xuống dưới tổng hiện có thì đạt luôn
    }
    var lop = str_(k.lop), si = activeStudents_().filter(function (h) { return str_(h.lop) === lop; }).length;
    if (!lop || !si) throw new Error('Chọn một lớp có học sinh.');
    if (si < 2) throw new Error('Lớp cần ít nhất 2 em để mở thử thách.');
    if (ds.some(function (t) { return t.lop === lop && tcTT_(t, today) === 'MO'; })) throw new Error('Lớp ' + lop + ' đang có một thử thách. Thầy chờ xong hoặc kết thúc sớm rồi mở cái mới.');
    var moi = { id: 'TC' + now.toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(), lop: lop, loai: loai, muc: muc,
      tu: nrNgayVn_(today), den: nrNgayVn_(den), siSo: si, loiHua: hua, trangThai: 'MO', datLuc: '', taoLuc: fmtDateTime_(new Date(now)) };
    appendRows_('ThuThach', [moi]);
    return { id: moi.id, dat: false };
  });
}
/** Kết thúc sớm: không thưởng, học sinh không thấy nữa. */
function apiAdminThuThachKet_(req) {
  requireTeacher_(req);
  var today = dayOf_(Date.now());
  return withLock_(function () {
    var t = tcDs_(true).filter(function (x) { return x.id === str_(req.id); })[0];
    if (!t) throw new Error('Không tìm thấy thử thách này.');
    if (tcTT_(t, today) !== 'MO') throw new Error('Thử thách này đã xong.');
    updateRow_('ThuThach', t._row, { trangThai: 'HUY' }, 'id', t.id);
    return true;
  });
}
