/* Nhân vật đồng hành (Pha 10): danh sách hướng, tên 10 cấp, ngưỡng XP, đường dẫn hình.
 * Ngưỡng phải trùng XP_CAP trong apps-script/Code.gs (kiểm thử TC-10.19).
 * Hình: assets/img/nhan-vat/<huong>-<cap>.svg — Tinh tú, Tu tiên chép từ web thói quen; 5 hướng mới vẽ bằng tools/ve-nhan-vat.js. */
(function (root) {
  var NGUONG = [0, 150, 390, 810, 1410, 2190, 3300, 4800, 6990, 10000];
  var HUONG = {
    tinhTu: { ten: 'Tinh tú', cap: ['Bụi vũ trụ', 'Tinh vân', 'Tiền sao', 'Sao sơ sinh', 'Ngôi sao', 'Sao đôi', 'Chòm sao', 'Cụm sao', 'Thiên hà', 'Tinh tú'] },
    tuTien: { ten: 'Tu tiên', cap: ['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hóa Thần', 'Luyện Hư', 'Hợp Thể', 'Đại Thừa', 'Độ Kiếp', 'Chân Tiên'] },
    phiHanhGia: { ten: 'Phi hành gia', moi: true, cap: ['Học viên', 'Phi công tập sự', 'Phi hành gia', 'Đi bộ ngoài không gian', 'Trạm vũ trụ', 'Đặt chân Mặt Trăng', 'Lên Sao Hỏa', 'Vành đai tiểu hành tinh', 'Vượt Sao Mộc', 'Nhà thám hiểm liên sao'] },
    luongTu: { ten: 'Lượng tử', moi: true, cap: ['Quark', 'Proton', 'Hạt nhân', 'Nguyên tử', 'Phân tử', 'Tinh thể', 'Siêu dẫn', 'Plasma', 'Hố đen', 'Vụ Nổ Lớn'] },
    nangLuong: { ten: 'Năng lượng', moi: true, cap: ['Pin tiểu', 'Bóng đèn', 'Động cơ điện', 'Máy phát', 'Tua-bin gió', 'Thủy điện', 'Điện mặt trời', 'Lò phản ứng', 'Mặt trời nhân tạo', 'Sao neutron'] },
    tocDo: { ten: 'Tốc độ', moi: true, cap: ['Xe đạp', 'Xe máy', 'Ô tô', 'Xe đua', 'Tàu cao tốc', 'Tàu đệm từ', 'Máy bay', 'Tên lửa', 'Tàu ánh sáng', 'Cỗ máy thời gian'] },
    meo: { ten: 'Mèo Schrödinger', moi: true, cap: ['Mèo trong hộp', 'Mèo hé mắt', 'Mèo chồng chập', 'Mèo đo đạc', 'Mèo vướng víu', 'Mèo xuyên hầm', 'Mèo sóng hạt', 'Mèo bất định', 'Mèo đa vũ trụ', 'Mèo ở mọi vũ trụ'] }
  };
  var MAC_DINH = 'tinhTu';

  function huong(h) { return HUONG[h] ? h : MAC_DINH; }
  /** Cấp 1…10 theo tổng XP. */
  function cap(xp) {
    var k = 1;
    for (var i = 1; i < NGUONG.length; i++) if (xp >= NGUONG[i]) k = i + 1;
    return k;
  }
  /** Tiến độ trong cấp hiện tại: {cap, tu, den (null ở cấp 10), phanTram, con}. */
  function tienDo(xp) {
    var k = cap(xp), tu = NGUONG[k - 1], den = k < 10 ? NGUONG[k] : null;
    return { cap: k, tu: tu, den: den, con: den == null ? 0 : den - xp, phanTram: den == null ? 100 : Math.max(0, Math.min(100, Math.round((xp - tu) / (den - tu) * 100))) };
  }
  function tenCap(h, k) { return HUONG[huong(h)].cap[Math.max(1, Math.min(10, k)) - 1]; }
  function hinh(h, k) { return 'assets/img/nhan-vat/' + huong(h) + '-' + Math.max(1, Math.min(10, k)) + '.svg'; }
  function img(h, k, size, alt) {
    var s = size || 64;
    return '<img class="nv-img" src="' + hinh(h, k) + '" width="' + s + '" height="' + s + '" alt="' + (alt == null ? tenCap(h, k) : alt) + '" loading="lazy">';
  }

  var NV = { NGUONG: NGUONG, HUONG: HUONG, MAC_DINH: MAC_DINH, huong: huong, cap: cap, tienDo: tienDo, tenCap: tenCap, hinh: hinh, img: img };
  if (typeof module === 'object' && module.exports) module.exports = NV;
  else root.NhanVat = NV;
})(this);
