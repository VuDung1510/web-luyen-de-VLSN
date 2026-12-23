// Test Pha 8 (người làm) — Soát câu hỏi, phần máy chủ. node tests/pha8.test.js
// Kho giả tự soạn (tests/fixtures/kho-gia.js → reviewRows), câu nhập tay tự soạn — không chứa nội dung kho/đề thật.
const assert = require('assert');
const { APP_VERSION: CUR_VERSION } = require('./version');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let passed = 0, failed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 6).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi: ' + JSON.stringify(r.data || '').slice(0, 200)); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const clearCache = (g) => Object.keys(g._cache).forEach((k) => delete g._cache[k]);
const H = K.HEADER;
const col = (name) => H.indexOf(name);

function world(opts = {}) {
  const g = createContext({ quiet: true });
  g.setup();
  const R = opts.rows ? { rows: opts.rows, ma: {} } : K.reviewRows();
  const k = K.install(g, { rows: R.rows });
  if (opts.noPLCol) {
    // kho cũ chưa có cột "Ghi chú phân loại"
    const data = g._external[k.khoId]._sheets['Kho câu hỏi']._data();
    data.forEach((r) => r.splice(col('Ghi chú phân loại'), 1));
  }
  const w = { g, k, ma: R.ma, rows: R.rows };
  w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.tTok }, b || {}));
  w.list = (b) => ok(w.call('adminReviewList', b));
  /** Đọc hết nhóm GHI_CHU (gọi tiếp theo cursor). */
  w.notes = (b) => {
    let r, cur, n = 0;
    do { r = w.list(Object.assign({ nhom: 'GHI_CHU', cursor: cur }, b || {})); cur = r.tiepTuc; n++; } while (cur != null && n < 200);
    r.soLan = n;
    return r;
  };
  w.byMa = Object.fromEntries(R.rows.map((x, i) => [x[0], Object.assign(x, { _hang: i + 2 })]));
  w.kho = () => g._external[k.khoId]._sheets['Kho câu hỏi'];
  return w;
}
const loiOf = (g, r) => g.bankToQuestion_(Object.fromEntries(Object.keys(g.BANK_COLS).map((kk) => [kk, r[col(g.BANK_COLS[kk][0])]]))).loi;

console.log('Soát câu (Pha 8) — máy chủ:');

t('APP_VERSION hiện hành; features có review, reportQ; setup tạo SoatCau, BaoLoiCau và 2 dòng CaiDat (chạy lại an toàn)', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.strictEqual(p.version, CUR_VERSION);
  assert.ok(p.features.includes('review') && p.features.includes('reportQ'));
  assert.strictEqual(p.baoLoi, true, 'CHO_BAO_LOI mặc định CO');
  assert.deepStrictEqual(w.g._sheets.SoatCau._data()[0], ['Mã câu', 'Chữ ký', 'Trạng thái', 'Ghi chú', 'Người soát', 'Cập nhật']);
  assert.deepStrictEqual(w.g._sheets.BaoLoiCau._data()[0], ['Khóa câu', 'Mã câu kho', 'Mã đề', 'STT', 'Mã HS', 'Lý do', 'Ghi chú', 'Lúc', 'Xử lý']);
  const cd = () => w.g._sheets.CaiDat._data().map((r) => r[0]);
  assert.ok(cd().includes('TU_KHOA_CAN_SOAT') && cd().includes('CHO_BAO_LOI'));
  const n = cd().length;
  w.g.setup();
  assert.strictEqual(cd().length, n, 'setup chạy lại không thêm dòng');
  assert.strictEqual(w.g.getSheetNames ? 0 : Object.keys(w.g._sheets).length, 24, 'tổng 24 trang tính (Pha 19 thêm ThuThach, Pha 18 thêm KyThi, ThiThu, Pha 10 thêm 3, Pha 12 thêm LoiNhac, Pha 13 thêm Nhom, CoVu, Pha 14 thêm HuyHieu, Pha 16 thêm HoiDap, NhomPhong, Pha 17 thêm ThuongDiem)');
});

t('TC-8.1 nhóm LOAI: đủ 5 lý do của BANK_LOI, đúng từng câu; câu tự luận Phần IV không vào danh sách', () => {
  const w = world();
  const r = w.list({ nhom: 'LOAI' });
  const got = Object.fromEntries(r.items.map((x) => [x.ma, x]));
  const want = w.rows.filter((x) => { const l = loiOf(w.g, x); return l && l !== 'tuLuan'; });
  assert.strictEqual(r.tong, want.length);
  assert.strictEqual(r.dem.LOAI, want.length);
  want.forEach((x) => {
    const it = got[x[0]];
    assert.ok(it, 'thiếu ' + x[0]);
    assert.strictEqual(it.chiTiet.loi, loiOf(w.g, x));
    assert.strictEqual(it.hang, x._hang, 'đúng số hàng trong Sheet kho');
    assert.ok(it.lyDo.indexOf(w.g.BANK_LOI[it.chiTiet.loi]) === 0, it.lyDo);
  });
  const lois = new Set(r.items.map((x) => x.chiTiet.loi));
  ['khongRoDang', 'khongDapAn', 'dapAnSai', 'thieuPhuongAn', 'thieuNoiDung'].forEach((l) => assert.ok(lois.has(l), 'thiếu lý do ' + l));
  assert.strictEqual(got[w.ma.khongRoDang].chiTiet.loi, 'khongRoDang');
  assert.strictEqual(got[w.ma.thieuNoiDung].chiTiet.loi, 'thieuNoiDung');
  const p3 = r.items.find((x) => x.chiTiet.loi === 'dapAnSai' && /cm/.test(x.lyDo));
  assert.ok(p3 && /đáp án không đúng định dạng: 3/.test(p3.lyDo), 'lý do kèm đáp án sai dạng: ' + (p3 && p3.lyDo));
  const tl = w.rows.find((x) => /Phần IV/.test(x[col('Dạng câu hỏi')]));
  assert.ok(!got[tl[0]], 'Phần IV không vào danh sách');
  // không lộ lời giải / đáp án đầy đủ trong danh sách
  const raw = JSON.stringify(r);
  assert.ok(!/"loiGiai"|"dapAn"|Lời giải mẫu/.test(raw), 'danh sách không có lời giải/đáp án');
});

t('TC-8.2 nhóm TRUNG: cặp cùng bài/phần/đáp án khác vài chữ → một cặp; khác đáp án hoặc khác bài → không', () => {
  const w = world();
  const r = w.list({ nhom: 'TRUNG' });
  const has = (a, b) => r.items.filter((x) => (x.ma === a && x.chiTiet.ma2 === b) || (x.ma === b && x.chiTiet.ma2 === a));
  const p = has(w.ma.trungA, w.ma.trungB);
  assert.strictEqual(p.length, 1, 'đúng một cặp, ghi cả hai mã');
  assert.ok(p[0].chiTiet.giong >= 70 && /^giống \d+ % L12/.test(p[0].lyDo), p[0].lyDo);
  assert.ok(p[0].chiTiet.tom2 && p[0].chiTiet.hang2 > 0);
  [w.ma.trungA, w.ma.trungB].forEach((a) => {
    assert.strictEqual(has(a, w.ma.khacDapAn).length, 0, 'khác đáp án → không');
    assert.strictEqual(has(a, w.ma.khacBai).length, 0, 'khác bài → không');
  });
});

/** Kho lớn n hàng, nội dung đa dạng (từ ngẫu nhiên có hạt giống); tỉ lệ hàng chưa có đáp án = bad (mặc định 10 %). */
function variedRows(n, bad) {
  let s = 12345;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
  const am = ['ba', 'bo', 'ca', 'cu', 'da', 'do', 'ga', 'ha', 'ke', 'la', 'ma', 'na', 'pa', 'ra', 'sa', 'ta', 'va', 'xa', 'tro', 'chi', 'ngu', 'kho', 'phi', 'thu', 'tri', 'nhi'];
  const word = () => am[Math.floor(rnd() * am.length)] + am[Math.floor(rnd() * am.length)];
  const rows = [];
  for (let i = 0; i < n; i++) {
    const phan = [1, 1, 1, 2, 3][i % 5];
    const words = Array.from({ length: 22 }, word).join(' ');
    const thieu = bad ? rnd() < bad : i % 10 === 9;
    rows.push(K.row({
      phan, cau: (i % 40) + 1, ch: i % 3, bai: i % 2 && i % 3 !== 2 ? 1 : 0, nguon: 'Nguồn lớn ' + (i % 7),
      dapAn: thieu ? '' : phan === 1 ? 'ABCD'[i % 4] : phan === 2 ? 'a) Đúng b) Sai c) Đúng d) Sai' : String((i % 9) + 1) + ',5',
      noiDung: `Câu số ${i + 1}: ${words}. Có công thức $p_{1}V_{1} = p_{2}V_{2}$.`
    }));
  }
  return rows;
}

t('TC-8.2 kho giả 13 000 hàng: adminReviewList nhóm TRUNG dưới 10 giây (gồm cả đọc kho, dựng chỉ mục)', () => {
  const w = world({ rows: variedRows(13000) });
  const t0 = Date.now();
  const r = w.list({ nhom: 'TRUNG' });
  const ms = Date.now() - t0;
  assert.ok(ms < 10000, 'TRUNG mất ' + ms + ' ms');
  const t1 = Date.now();
  w.list({ nhom: 'TRUNG' });
  console.log(`      (13 000 hàng, 10 % lỗi: lần đầu ${ms} ms, lần sau (đệm) ${Date.now() - t1} ms; ${r.tong} cặp)`);
});

t('TC-8.13 (khuyến nghị) kho giả 13 000 hàng, 72 % hàng chưa có đáp án như kho thật: chỉ mục v2 dưới 2 MB, vẫn được nhớ tạm', () => {
  const w = world({ rows: variedRows(13000, 0.72) });
  const packed = w.g.bankBuildIndex_();
  assert.strictEqual(packed.v, 2);
  const sp = w.g.bankSplit_(packed);
  const a = Buffer.byteLength(sp.chinh, 'utf8'), b = Buffer.byteLength(sp.phu, 'utf8');
  assert.ok(a < 2000000 && b < 2000000, `chính ${a}, phụ ${b} byte`);
  const meta = ok(w.call('adminBankMeta'));
  assert.ok(!meta.canhBao.some((c) => /quá lớn/.test(c)), 'chỉ mục vẫn được nhớ tạm');
  // lần sau đọc từ đệm: không mở kho
  w.g._resetStats();
  const r = w.list({ nhom: 'LOAI' });
  assert.strictEqual(w.g._stats.openById, 0, 'đọc chỉ mục từ đệm');
  assert.ok(r.tong > 9000 && r.items[0].tom, 'câu lỗi có tóm tắt (từ bản phụ)');
  console.log(`      (chỉ mục v2: chính ${a} byte = ${(a / 1048576).toFixed(2)} MB, phụ ${b} byte = ${(b / 1048576).toFixed(2)} MB; số đo trước/sau: node tests/measure-pha8.js)`);
});

/** Thêm một bài nộp (KetQua hoặc KetQuaLuyenTap) với các câu cho trước. Mặc định mỗi bài một học sinh khác (vòng 2, R-5). */
let soHS = 0;
function addResult(w, sheet, items, extra) {
  w.g.appendRows_(sheet, [Object.assign({
    nopLuc: '01/12/2026 10:00:00', hoTen: 'Học Sinh Mẫu', lop: '12A1', tieuDe: 'Đề thử', diem: 5, id: (sheet === 'KetQua' ? 'R' : 'LT') + Math.random().toString(36).slice(2, 9),
    studentId: 'HSX' + (++soHS), examId: sheet === 'KetQua' ? 'DEKQ' : 'LUYEN_TAP', kieu: 'TU_TAO',
    chiTiet: JSON.stringify(items)
  }, extra || {})]);
}

t('TC-8.3 nhóm KQ: 12 lượt 1 đúng → có; 12 lượt 8 chọn cùng phương án sai → có; 9 lượt 0 đúng → không; đếm cả KetQua và KetQuaLuyenTap', () => {
  const w = world();
  const tn = w.rows.filter((x) => /Phần I –/.test(x[col('Dạng câu hỏi')]) && !loiOf(w.g, x)).map((x) => x[0]);
  const [A, B, C, D, E] = tn;
  const it = (k, a, c, extra) => Object.assign({ s: 1, l: 'TN', a, sc: c ? 0.25 : 0, m: 0.25, c: c ? 1 : 0, k }, extra || {});
  // A: 6 lượt KetQua + 6 lượt luyện tập, 1 đúng
  for (let i = 0; i < 6; i++) addResult(w, 'KetQua', [it(A, i === 0 ? 'A' : 'B', i === 0)]);
  for (let i = 0; i < 6; i++) addResult(w, 'KetQuaLuyenTap', [Object.assign(it(A, 'D', false), { q: A })]);
  // B: 12 lượt, 4 đúng, 8 chọn C (sai)
  for (let i = 0; i < 12; i++) addResult(w, 'KetQua', [it(B, i < 4 ? 'A' : 'C', i < 4)]);
  // C: 9 lượt, 0 đúng → chưa đủ lượt
  for (let i = 0; i < 9; i++) addResult(w, 'KetQua', [it(C, 'B', false)]);
  // D: 6 KetQua + 5 luyện tập (chỉ đủ 10 lượt khi đếm cả hai), 1 đúng
  for (let i = 0; i < 6; i++) addResult(w, 'KetQua', [it(D, 'B', i === 0)]);
  for (let i = 0; i < 5; i++) addResult(w, 'KetQuaLuyenTap', [Object.assign(it(null, 'B', false), { q: D, k: undefined })]);
  // E: bài cũ không có trường k → lấy mã kho qua CauHoi (đề DEKQ, câu 3)
  w.g.appendRows_('CauHoi', [{ examId: 'DEKQ', stt: 3, phan: 1, loai: 'TN', noiDung: 'x', A: 'a', B: 'b', C: 'c', D: 'd', dapAn: 'A', maKho: E }]);
  for (let i = 0; i < 10; i++) addResult(w, 'KetQua', [{ s: 3, l: 'TN', a: 'B', sc: 0, m: 0.25, c: 0 }]);
  clearCache(w.g);
  const r = w.list({ nhom: 'KQ' });
  const by = Object.fromEntries(r.items.map((x) => [x.ma, x]));
  assert.ok(by[A], 'A: 12 lượt, 1 đúng');
  assert.strictEqual(by[A].chiTiet.luot, 12);
  assert.ok(/^12 lượt, 8 % đúng/.test(by[A].lyDo), by[A].lyDo);
  assert.ok(by[B] && /12 lượt, 33 % đúng, 67 % chọn C/.test(by[B].lyDo), by[B] && by[B].lyDo);
  assert.ok(!by[C], 'C: 9 lượt chưa đủ');
  assert.ok(by[D] && by[D].chiTiet.luot === 11, 'D: đếm cả KetQuaLuyenTap');
  assert.ok(by[E] && by[E].chiTiet.luot === 10, 'E: mã kho qua CauHoi');
  assert.ok(!/"dapAn"|"loiGiai"/.test(JSON.stringify(r)));
});

t('Vòng 2 (R-5) nhóm KQ: không đếm lượt bỏ trống; mỗi học sinh chỉ tính lượt đầu tiên với mỗi câu', () => {
  const w = world();
  const tn = w.rows.filter((x) => /Phần I –/.test(x[col('Dạng câu hỏi')]) && !loiOf(w.g, x)).map((x) => x[0]);
  const [A, B] = tn;
  const it = (k, a, c) => ({ s: 1, l: 'TN', a, sc: c ? 0.25 : 0, m: 0.25, c: c ? 1 : 0, k });
  // A: 1 em làm sai 12 lần (luyện lại câu đã sai) → chỉ 1 lượt; B: 9 em sai + 5 em bỏ trống → 9 lượt
  for (let i = 0; i < 12; i++) addResult(w, 'KetQuaLuyenTap', [Object.assign(it(A, 'B', false), { q: A })], { studentId: 'HS_LAP', nopLuc: '02/12/2026 10:0' + (i % 10) + ':00' });
  for (let i = 0; i < 9; i++) addResult(w, 'KetQua', [it(B, 'C', false)]);
  for (let i = 0; i < 5; i++) addResult(w, 'KetQua', [it(B, '', false)]);
  // lượt đầu đúng, các lượt sau sai: tính lượt đầu (theo giờ nộp, không theo thứ tự hàng)
  addResult(w, 'KetQua', [it(B, 'A', true)], { studentId: 'HS_DAU', nopLuc: '03/12/2026 09:00:00' });
  addResult(w, 'KetQua', [it(B, 'C', false)], { studentId: 'HS_DAU', nopLuc: '03/12/2026 08:00:00' });
  clearCache(w.g);
  let by = Object.fromEntries(w.list({ nhom: 'KQ' }).items.map((x) => [x.ma, x]));
  assert.ok(!by[A], 'A: một em làm lại nhiều lần chỉ tính 1 lượt');
  assert.ok(by[B] && by[B].chiTiet.luot === 10 && by[B].chiTiet.dung === 0, 'B: 9 em + lượt đầu (sai) của HS_DAU = 10 lượt, bỏ trống không tính: ' + JSON.stringify(by[B] && by[B].chiTiet));
  // bài nộp mới → đệm KQ theo thế hệ KetQua tự tính lại
  addResult(w, 'KetQua', [it(A, 'B', false)]);
  w.g.bumpGen_('KetQua');
  by = Object.fromEntries(w.list({ nhom: 'KQ' }).items.map((x) => [x.ma, x]));
  assert.ok(!by[A], 'A mới 2 lượt');
});

t('TC-8.4 nhóm GHI_CHU: lời giải "[CẦN GV KIỂM TRA]", Ghi chú phân loại; cụm mới có hiệu lực sau Đọc lại kho; chia lô có cursor', () => {
  const w = world();
  let r = w.notes();
  let by = Object.fromEntries(r.items.map((x) => [x.ma, x]));
  assert.ok(by[w.ma.ghiChuLG] && by[w.ma.ghiChuLG].chiTiet.cot === 'LG' && /Lời giải có “CẦN GV KIỂM TRA”/.test(by[w.ma.ghiChuLG].lyDo), JSON.stringify(by[w.ma.ghiChuLG]));
  assert.ok(by[w.ma.ghiChuPL] && by[w.ma.ghiChuPL].chiTiet.cot === 'PL');
  assert.strictEqual(r.dem.GHI_CHU, r.tong);
  // nhóm khác đếm được GHI_CHU khi đã có trong đệm
  assert.strictEqual(w.list({ nhom: 'LOAI' }).dem.GHI_CHU, r.tong);
  // thêm cụm mới, sửa lời giải một câu kho, Đọc lại kho
  const target = w.rows.find((x) => /Phần II –/.test(x[col('Dạng câu hỏi')]) && !loiOf(w.g, x));
  w.kho()._data()[target._hang - 1][col('Lời giải')] = 'Cần xem lại đơn vị ở ý c.';
  K.setSetting(w.g, { TU_KHOA_CAN_SOAT: 'CẦN GV KIỂM TRA; thầy kiểm tra giúp; xem lại đơn vị' });
  ok(w.call('adminBankMeta', { refresh: true }));
  r = w.notes();
  by = Object.fromEntries(r.items.map((x) => [x.ma, x]));
  assert.ok(by[target[0]] && /xem lại đơn vị/.test(by[target[0]].lyDo), 'cụm mới có hiệu lực');
  assert.deepStrictEqual(r.tuKhoa, ['CẦN GV KIỂM TRA', 'thầy kiểm tra giúp', 'xem lại đơn vị']);
  // vòng 2 (K-2): sửa tay CaiDat khi đệm CaiDat còn → "Đọc lại kho" có hiệu lực ngay
  w.g._sheets.CaiDat._data().find((x) => x[0] === 'TU_KHOA_CAN_SOAT')[1] = 'CẦN GV KIỂM TRA; xem lại đơn vị; Ghi chú tay mới';
  ok(w.call('adminBankMeta', { refresh: true }));
  assert.deepStrictEqual(w.notes().tuKhoa, ['CẦN GV KIỂM TRA', 'xem lại đơn vị', 'Ghi chú tay mới']);
  // vòng 2 (K-2): lưu được ở trang Cài đặt
  const gs = ok(w.call('adminGetSettings')).map((x) => x.khoa);
  assert.ok(gs.includes('TU_KHOA_CAN_SOAT') && gs.includes('CHO_BAO_LOI'), 'trang Cài đặt có 2 khóa mới');
  ok(w.call('adminSaveSettings', { settings: { TU_KHOA_CAN_SOAT: 'CẦN GV KIỂM TRA; thầy kiểm tra giúp; xem lại đơn vị', CHO_BAO_LOI: 'KHONG' } }));
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, false, 'CHO_BAO_LOI lưu qua Cài đặt có hiệu lực ngay');
  ok(w.call('adminSaveSettings', { settings: { CHO_BAO_LOI: 'CO' } }));
  assert.deepStrictEqual(w.notes().tuKhoa, ['CẦN GV KIỂM TRA', 'thầy kiểm tra giúp', 'xem lại đơn vị']);
  // chia lô: 20 hàng/lần, mỗi lần một lô (mốc thời gian = 0)
  clearCache(w.g);
  w.g.REVIEW_GC_ROWS = 20; w.g.BANK_TIME_LIMIT_MS = -1;
  const r2 = w.notes();
  w.g.REVIEW_GC_ROWS = 3000; w.g.BANK_TIME_LIMIT_MS = 270000;
  assert.ok(r2.soLan >= 3, 'chạy nhiều lô: ' + r2.soLan);
  assert.deepStrictEqual(r2.items.map((x) => x.ma).sort(), r.items.map((x) => x.ma).sort());
  // lô giữa chừng trả tiepTuc và tiến độ
  clearCache(w.g);
  w.g.REVIEW_GC_ROWS = 20; w.g.BANK_TIME_LIMIT_MS = -1;
  const mid = w.list({ nhom: 'GHI_CHU' });
  w.g.REVIEW_GC_ROWS = 3000; w.g.BANK_TIME_LIMIT_MS = 270000;
  assert.strictEqual(mid.tiepTuc, 22);
  assert.deepStrictEqual(mid.tienDo, { xong: 20, tong: w.rows.length });
  assert.strictEqual(mid.items.length, 0);
});

t('TC-8.4 kho không có cột "Ghi chú phân loại" vẫn chạy (Ngân hàng, Soát câu, Xem đầy đủ)', () => {
  const w = world({ noPLCol: true });
  const meta = ok(w.call('adminBankMeta'));
  assert.ok(meta.dungDuoc > 0);
  const r = w.notes();
  const mas = r.items.map((x) => x.ma);
  assert.ok(mas.includes(w.ma.ghiChuLG), 'lời giải vẫn được đọc');
  assert.ok(!mas.includes(w.ma.ghiChuPL), 'không có cột → không có ghi chú PL');
  const q = ok(w.call('adminBankToQuestions', { maKho: [w.ma.trungA] }));
  assert.strictEqual(q.questions.length, 1);
});

t('TC-8.5 Đã soát → ẩn; "Hiện cả câu đã soát" → có nhãn; đánh dấu 2 lần 1 hàng; sửa kho + Đọc lại kho → "Đã đổi sau khi soát"', () => {
  const w = world();
  const X = w.ma.khongRoDang;
  const inList = (b) => w.list(Object.assign({ nhom: 'LOAI' }, b)).items.find((x) => x.ma === X);
  assert.ok(inList());
  const m1 = ok(w.call('adminReviewMark', { ma: X, trangThai: 'DA_SOAT' }));
  assert.strictEqual(m1.n, 1);
  assert.ok(!inList(), 'đã soát → ẩn');
  const shown = inList({ hienDaSoat: true });
  assert.ok(shown && shown.trangThai === 'DA_SOAT' && shown.nguoi === 'mật khẩu quản trị', JSON.stringify(shown));
  ok(w.call('adminReviewMark', { ma: X, trangThai: 'CAN_SUA', ghiChu: 'Thiếu dạng câu, sửa cột Dạng câu hỏi' }));
  const soat = () => w.g._sheets.SoatCau._data().slice(1).filter((r) => r[0] === X);
  assert.strictEqual(soat().length, 1, 'đánh dấu 2 lần không tạo 2 hàng');
  const cs = inList();
  assert.ok(cs && cs.trangThai === 'CAN_SUA' && cs.ghiChu === 'Thiếu dạng câu, sửa cột Dạng câu hỏi', 'Cần sửa luôn hiện kèm ghi chú');
  ok(w.call('adminReviewMark', { ma: X, trangThai: 'DA_SOAT' }));
  assert.strictEqual(soat().length, 1);
  assert.ok(!inList());
  // sửa nội dung câu trong kho giả rồi đọc lại kho
  w.kho()._data()[w.byMa[X]._hang - 1][col('Nội dung câu hỏi')] += ' (đã sửa)';
  ok(w.call('adminBankMeta', { refresh: true }));
  const ch = inList();
  assert.ok(ch && ch.trangThai === 'DOI_SAU_SOAT', 'câu hiện lại với nhãn Đã đổi sau khi soát: ' + JSON.stringify(ch));
  // bỏ dấu (trạng thái rỗng): vẫn một hàng, câu hiện như chưa soát
  ok(w.call('adminReviewMark', { ma: X, trangThai: '' }));
  assert.strictEqual(soat().length, 1);
  assert.strictEqual(inList().trangThai, '');
  // cặp nghi trùng: ẩn khi cả hai câu Đã soát
  const pair = () => w.list({ nhom: 'TRUNG' }).items.find((x) => x.ma === w.ma.trungA && x.chiTiet.ma2 === w.ma.trungB);
  assert.ok(pair());
  ok(w.call('adminReviewMark', { ma: [w.ma.trungA, w.ma.trungB], trangThai: 'DA_SOAT' }));
  assert.ok(!pair(), 'cặp ẩn khi cả hai đã soát');
  // lỗi rõ ràng
  assert.ok(/Trạng thái soát không hợp lệ/.test(err(w.call('adminReviewMark', { ma: X, trangThai: 'XYZ' }))));
  assert.ok(/Không tìm thấy câu/.test(err(w.call('adminReviewMark', { ma: 'KHONG-CO-MA', trangThai: 'DA_SOAT' }))));
  // G-3 (vòng 2): ghi chú dài quá 500 ký tự thì cắt bớt
  ok(w.call('adminReviewMark', { ma: X, trangThai: 'CAN_SUA', ghiChu: 'x'.repeat(501) }));
  assert.strictEqual(String(w.g._sheets.SoatCau._data().find((r) => r[0] === X)[3]).length, 500);
});

t('TC-8.7 liên kết kho: đúng id kho, gid trang "Kho câu hỏi", số hàng; không có trong phản hồi của học sinh', () => {
  const w = world();
  const gid = w.kho().getSheetId();
  const meta = ok(w.call('adminBankMeta'));
  assert.strictEqual(meta.link, `https://docs.google.com/spreadsheets/d/${w.k.khoId}/edit#gid=${gid}`);
  const r = w.list({ nhom: 'LOAI' });
  assert.strictEqual(r.link, meta.link);
  const it = r.items.find((x) => x.ma === w.ma.thieuNoiDung);
  assert.strictEqual(it.hang, w.byMa[w.ma.thieuNoiDung]._hang);
  assert.strictEqual(w.kho()._data()[it.hang - 1][0], w.ma.thieuNoiDung, 'range=A<hàng> trỏ đúng hàng của mã câu');
  const bl = ok(w.call('adminBankList', { filter: { q: w.ma.trungA }, page: 1, size: 20 }));
  assert.strictEqual(bl.items[0].hang, w.byMa[w.ma.trungA]._hang);
  // học sinh: mọi phản hồi không chứa id kho
  const outs = [w.g.call('publicConfig'), w.g.call('bootstrap', { token: w.sTok }), w.g.call('listExams', { token: w.sTok }), w.g.call('myResults', { token: w.sTok })];
  outs.forEach((o) => assert.ok(!JSON.stringify(o).includes(w.k.khoId), 'lộ id kho'));
});

t('TC-8.8 Ngân hàng: không tick như cũ; caLoi tìm được câu lỗi có nhãn lý do; ma trận / đề gốc / giỏ không lấy câu lỗi', () => {
  const w = world();
  const X = w.ma.khongRoDang;
  const meta = ok(w.call('adminBankMeta'));
  const normal = ok(w.call('adminBankList', { filter: {}, page: 1, size: 100 }));
  assert.strictEqual(normal.tong, meta.dungDuoc);
  assert.ok(normal.items.every((x) => !x.loi));
  assert.strictEqual(ok(w.call('adminBankList', { filter: { q: X }, page: 1, size: 20 })).tong, 0, 'không tick: không thấy câu lỗi');
  const bad = ok(w.call('adminBankList', { filter: { q: X }, caLoi: true, page: 1, size: 20 }));
  assert.strictEqual(bad.tong, 1);
  assert.strictEqual(bad.items[0].loi, 'khongRoDang');
  assert.strictEqual(bad.items[0].lyDo, w.g.BANK_LOI.khongRoDang);
  // tìm theo nội dung câu lỗi cũng được (tom giữ cho mọi hàng)
  const pl = w.rows.find((x) => loiOf(w.g, x) === 'thieuPhuongAn');
  assert.ok(ok(w.call('adminBankList', { filter: { q: 'Câu hỏi mẫu số ' + pl[col('Nội dung câu hỏi')].match(/số (\d+)/)[1] + ' ' }, caLoi: true, page: 1, size: 20 })).items.some((x) => x.maKho === pl[0]));
  const all = ok(w.call('adminBankList', { filter: {}, caLoi: true, page: 1, size: 100 }));
  assert.ok(all.tong > meta.dungDuoc);
  const badSet = new Set(w.rows.filter((x) => loiOf(w.g, x)).map((x) => x[0]));
  const mx = ok(w.call('adminBankMatrix', { so: { TN: 200, DS: 200, TL: 100 } }));
  assert.ok(mx.maKho.length > 0 && mx.maKho.every((m) => !badSet.has(m)), 'ma trận không lấy câu lỗi');
  ['Nguồn mẫu E', 'Nguồn mẫu F', 'Nguồn mẫu A'].forEach((n) => {
    const src = ok(w.call('adminBankSource', { nguon: n }));
    assert.ok(src.items.every((x) => !badSet.has(x.maKho)), 'đề gốc không lấy câu lỗi: ' + n);
  });
  const tq = ok(w.call('adminBankToQuestions', { maKho: [X, w.ma.trungA] }));
  assert.deepStrictEqual(tq.questions.map((q) => q.maKho), [w.ma.trungA], 'giỏ/tạo đề không lấy câu lỗi');
  assert.ok(tq.canhBao.some((c) => c.includes(X)));
  assert.strictEqual(tq.hang[w.ma.trungA], w.byMa[w.ma.trungA]._hang);
  // Xem đầy đủ câu lỗi (caLoi): đọc nguyên hàng, không chép hình, không thành câu đề
  const v = ok(w.call('adminBankToQuestions', { maKho: [X], caLoi: true }));
  assert.strictEqual(v.questions.length, 0);
  assert.strictEqual(v.caLoi.length, 1);
  assert.strictEqual(v.caLoi[0].hang, w.byMa[X]._hang);
  assert.strictEqual(v.caLoi[0].lyDo, w.g.BANK_LOI.khongRoDang);
  assert.ok('dapAnGoc' in v.caLoi[0] && 'loiGiai' in v.caLoi[0]);
});

t('TC-8.9 phân quyền: học sinh gọi adminReviewList, adminReviewMark bị từ chối; giáo viên gọi reportQuestion bị từ chối', () => {
  const w = world();
  assert.ok(/AUTH|quyền giáo viên/.test(err(w.call('adminReviewList', { nhom: 'LOAI' }, w.sTok))));
  assert.ok(/AUTH|quyền giáo viên/.test(err(w.call('adminReviewMark', { ma: w.ma.khongRoDang, trangThai: 'DA_SOAT' }, w.sTok))));
  assert.ok(/AUTH/.test(err(w.g.call('adminReviewList', { nhom: 'LOAI' }))), 'không token');
  assert.ok(/dành cho học sinh/.test(err(w.call('reportQuestion', { resultId: 'X', stt: 1, lyDo: 'KHAC' }))));
  assert.strictEqual(w.g._sheets.SoatCau._data().length, 1, 'không ghi gì');
});

t('TC-8.10 Sheet cũ chưa có SoatCau/BaoLoiCau và 2 dòng CaiDat: danh sách chạy, lần ghi đầu tự tạo trang tính; chỉ mục v1 trong đệm bị bỏ qua', () => {
  const w = world();
  const ss = w.g.SpreadsheetApp.getActiveSpreadsheet();
  ['SoatCau', 'BaoLoiCau'].forEach((n) => ss.deleteSheet(ss.getSheetByName(n)));
  const cd = w.g._sheets.CaiDat._data();
  for (let i = cd.length - 1; i >= 1; i--) if (/^(TU_KHOA_CAN_SOAT|CHO_BAO_LOI)$/.test(cd[i][0])) cd.splice(i, 1);
  clearCache(w.g);
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, true, 'thiếu CHO_BAO_LOI → mặc định bật');
  const r = w.list({ nhom: 'BAO_LOI' });
  assert.strictEqual(r.tong, 0);
  assert.ok(w.notes().items.some((x) => x.ma === w.ma.ghiChuLG), 'thiếu TU_KHOA_CAN_SOAT → cụm mặc định');
  assert.ok(!w.g._sheets.SoatCau, 'đọc không tạo trang tính');
  ok(w.call('adminReviewMark', { ma: w.ma.khongRoDang, trangThai: 'DA_SOAT' }));
  assert.ok(w.g._sheets.SoatCau, 'lần ghi đầu tự tạo SoatCau');
  assert.deepStrictEqual([...w.g._sheets.SoatCau._data()[0]], [...w.g.SCHEMA.SoatCau.map((d) => d[1])]);
  // chỉ mục v1 (bản 1.8.0) đang nằm trong đệm → bị bỏ qua, dựng lại v2
  const gen = w.g._cache.bankgen.v;
  const v1 = JSON.stringify({ v: 1, id: w.k.khoId, docLuc: 'x', d: { lop: [], chuong: [], bai: [], nguon: [] }, r: [] });
  w.g.cachePutChunked_(w.g.CacheService.getScriptCache(), 'bk_' + gen, v1, 600, 2000000);
  const meta = ok(w.call('adminBankMeta'));
  assert.ok(meta.tong > 0, 'không dùng chỉ mục v1 rỗng');
  assert.ok(meta.link.includes(w.k.khoId));
});

/** Đề nhập tay (n câu Phần I, đáp án A) do giáo viên lưu. */
function manualExam(w, n, exam) {
  const qs = Array.from({ length: n }, (_, i) => ({ loai: 'TN', noiDung: `Câu nhập tay tự soạn số ${i + 1}`, A: 'a', B: 'b', C: 'c', D: 'd', dapAn: 'A', loiGiai: 'Lời giải tự soạn.' }));
  return ok(w.call('adminSaveExam', { exam: Object.assign({ tieuDe: 'Đề thử báo lỗi', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'NGAY' }, exam || {}), questions: qs })).id;
}
function doExam(w, eid, tok, answers) {
  const s = ok(w.g.call('startExam', { token: tok || w.sTok, examId: eid }));
  return ok(w.g.call('submitExam', { token: tok || w.sTok, attemptToken: s.attemptToken, answers: answers || { 1: 'B' } }));
}

t('TC-8.11 báo lỗi: ghi BaoLoiCau, vào nhóm BAO_LOI với số em; đề chưa cho xem / câu không có / bài của em khác → từ chối; lần 11 trong ngày → từ chối', () => {
  const w = world();
  w.g.appendRows_('HocSinh', [{ id: 'HS0002', hoTen: 'Học Sinh Hai', lop: '12A1', ngaySinh: '01/01/2008', trangThai: 'HOAT_DONG' }]);
  clearCache(w.g);
  const s2 = ok(w.g.call('loginPin', { studentId: 'HS0002', pin: '0101' })).token;
  const E = manualExam(w, 12);
  const r1 = doExam(w, E);
  const r2 = doExam(w, E, s2);
  const html = '<b>đậm</b><script>alert(1)</script>';
  const rep = ok(w.call('reportQuestion', { resultId: r1.id, stt: 1, lyDo: 'DAP_AN', ghiChu: html }, w.sTok));
  assert.deepStrictEqual(rep, { ok: true, capNhat: false }, 'phản hồi không chứa thêm dữ liệu');
  ok(w.call('reportQuestion', { resultId: r2.id, stt: 1, lyDo: 'HINH' }, s2));
  const rows = () => w.g._sheets.BaoLoiCau._data().slice(1);
  assert.strictEqual(rows().length, 2);
  assert.strictEqual(rows()[0][0], E + '#1', 'khóa câu gõ tay = examId#stt');
  assert.strictEqual(rows()[0][6], html, 'ghi chú lưu nguyên văn');
  const L = w.list({ nhom: 'BAO_LOI' });
  const it = L.items.find((x) => x.ma === E + '#1');
  assert.ok(it && it.chiTiet.soEm === 2 && /^2 học sinh báo/.test(it.lyDo), JSON.stringify(it));
  assert.strictEqual(it.chiTiet.ghiChu[0], html, 'giáo viên thấy nguyên văn (giao diện tự thoát HTML)');
  assert.strictEqual(it.examId, E);
  // báo lại cùng câu → cập nhật hàng cũ
  assert.strictEqual(ok(w.call('reportQuestion', { resultId: r1.id, stt: 1, lyDo: 'KHAC', ghiChu: 'sửa lại' }, w.sTok)).capNhat, true);
  assert.strictEqual(rows().length, 2);
  // câu không có trong bài / bài của em khác / lý do lạ / ghi chú dài
  assert.ok(/không có trong bài/.test(err(w.call('reportQuestion', { resultId: r1.id, stt: 99, lyDo: 'KHAC' }, w.sTok))));
  assert.ok(/Không tìm thấy bài làm/.test(err(w.call('reportQuestion', { resultId: r2.id, stt: 2, lyDo: 'KHAC' }, w.sTok))));
  assert.ok(/lý do/.test(err(w.call('reportQuestion', { resultId: r1.id, stt: 2, lyDo: 'XYZ' }, w.sTok))));
  // G-3 (vòng 2): ghi chú dài quá 300 ký tự thì cắt bớt (báo lại cùng câu → cập nhật hàng cũ)
  ok(w.call('reportQuestion', { resultId: r1.id, stt: 2, lyDo: 'KHAC', ghiChu: 'y'.repeat(301) }, w.sTok));
  assert.ok(w.g._sheets.BaoLoiCau._data().slice(1).every((r) => String(r[6]).length <= 300));
  // đề chưa cho xem đáp án (KHONG; SAU_HAN đang mở) → từ chối
  const E2 = manualExam(w, 2, { hienLoiGiai: 'KHONG' });
  const r3 = doExam(w, E2);
  assert.ok(/chưa được công bố đáp án/.test(err(w.call('reportQuestion', { resultId: r3.id, stt: 1, lyDo: 'DAP_AN' }, w.sTok))));
  const E3 = manualExam(w, 2, { hienLoiGiai: 'SAU_HAN' });
  const r4 = doExam(w, E3);
  assert.ok(/chưa được công bố đáp án/.test(err(w.call('reportQuestion', { resultId: r4.id, stt: 1, lyDo: 'DAP_AN' }, w.sTok))));
  // 10 báo lỗi/ngày: em đã có 1 (câu 1) → thêm câu 2..10 được, câu 11 bị từ chối
  for (let s = 2; s <= 10; s++) ok(w.call('reportQuestion', { resultId: r1.id, stt: s, lyDo: 'KHAC' }, w.sTok));
  assert.ok(/tối đa 10/.test(err(w.call('reportQuestion', { resultId: r1.id, stt: 11, lyDo: 'KHAC' }, w.sTok))));
  assert.strictEqual(ok(w.call('reportQuestion', { resultId: r1.id, stt: 5, lyDo: 'HINH' }, w.sTok)).capNhat, true, 'cập nhật câu đã báo vẫn được');
  // giáo viên Đã soát → báo lỗi chuyển DA_XU_LY, câu rời nhóm BAO_LOI
  const m = ok(w.call('adminReviewMark', { ma: E + '#1', trangThai: 'DA_SOAT' }));
  assert.strictEqual(m.xuLy, 2);
  assert.ok(rows().filter((r) => r[0] === E + '#1').every((r) => r[8] === 'DA_XU_LY'));
  assert.ok(!w.list({ nhom: 'BAO_LOI' }).items.some((x) => x.ma === E + '#1'));
  // báo lại sau khi đã xử lý → hàng mới, câu hiện lại
  ok(w.call('reportQuestion', { resultId: r2.id, stt: 1, lyDo: 'DAP_AN' }, s2));
  assert.ok(w.list({ nhom: 'BAO_LOI' }).items.some((x) => x.ma === E + '#1' && x.chiTiet.soEm === 1));
  // CHO_BAO_LOI = KHONG → publicConfig.baoLoi false, action bị từ chối
  K.setSetting(w.g, { CHO_BAO_LOI: 'KHONG' }); clearCache(w.g);
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, false);
  assert.ok(/tắt chức năng báo lỗi/.test(err(w.call('reportQuestion', { resultId: r2.id, stt: 2, lyDo: 'KHAC' }, s2))));
});

t('TC-8.11 báo lỗi câu kho: khóa = mã kho (đề thi và bài luyện tập); câu luyện tập đang thi bị ẩn đáp án → từ chối', () => {
  const w = world();
  K.setSetting(w.g, { CHO_LUYEN_TAP: 'CO' });
  let r;
  do { r = ok(w.call('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  const q = ok(w.call('adminBankToQuestions', { maKho: [w.ma.trungA] })).questions[0];
  const E = ok(w.call('adminSaveExam', { exam: { tieuDe: 'Đề kho', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'NGAY' }, questions: [q] })).id;
  const res = doExam(w, E);
  ok(w.call('reportQuestion', { resultId: res.id, stt: 1, lyDo: 'DAP_AN' }, w.sTok));
  const row = w.g._sheets.BaoLoiCau._data()[1];
  assert.strictEqual(row[0], w.ma.trungA);
  assert.strictEqual(row[1], w.ma.trungA);
  const it = w.list({ nhom: 'BAO_LOI' }).items.find((x) => x.ma === w.ma.trungA);
  assert.ok(it && it.hang === w.byMa[w.ma.trungA]._hang, 'câu kho có số hàng để mở Sheet kho');
  // bài luyện tập: câu không bị chặn → báo được, khóa = mã kho
  const s = ok(w.g.call('practiceStart', { token: w.sTok, kieu: 'TU_TAO', so: { TN: 5 }, phut: 10 }));
  const pr = ok(w.g.call('submitExam', { token: w.sTok, attemptToken: s.attemptToken, answers: {} }));
  const item = pr.items.find((x) => !x.an && !x.go);
  ok(w.call('reportQuestion', { resultId: pr.id, stt: item.stt, lyDo: 'THIEU_DU_KIEN' }, w.sTok));
  const last = w.g._sheets.BaoLoiCau._data().slice(-1)[0];
  assert.ok(/^L1[12]C/.test(last[0]) && last[2] === 'LUYEN_TAP', JSON.stringify(last));
  // câu trungA đang nằm trong đề đang mở → trong bài luyện tập bị ẩn đáp án → không báo được
  const pq = w.g._sheets.KetQuaLuyenTap._data();
  const hdr = pq[0];
  const fake = Object.fromEntries(hdr.map((h, i) => [h, pq[1][i]]));
  const det = JSON.parse(fake['Chi tiết (JSON)']);
  det[0].q = w.ma.trungA; det[0].k = w.ma.trungA;
  pq[1][hdr.indexOf('Chi tiết (JSON)')] = JSON.stringify(det);
  clearCache(w.g);
  assert.ok(/chưa được công bố đáp án/.test(err(w.call('reportQuestion', { resultId: pr.id, stt: det[0].s, lyDo: 'DAP_AN' }, w.sTok))));
});

t('Vòng 2 (R-1) báo lỗi câu đã bị xóa (câu gõ tay rút khỏi đề, đề xóa, mã kho không còn) → nhãn "câu đã xóa", Đã soát được, báo lỗi DA_XU_LY', () => {
  const w = world();
  const E = manualExam(w, 3);
  const r1 = doExam(w, E);
  ok(w.call('reportQuestion', { resultId: r1.id, stt: 3, lyDo: 'DAP_AN' }, w.sTok));
  ok(w.call('reportQuestion', { resultId: r1.id, stt: 2, lyDo: 'HINH' }, w.sTok));
  ok(w.call('adminReviewMark', { ma: E + '#2', trangThai: 'CAN_SUA', ghiChu: 'xem hình' })); // dấu ghi khi câu còn
  // giáo viên rút câu 3 khỏi đề
  const qs = Array.from({ length: 2 }, (_, i) => ({ loai: 'TN', noiDung: `Câu nhập tay tự soạn số ${i + 1}`, A: 'a', B: 'b', C: 'c', D: 'd', dapAn: 'A' }));
  ok(w.call('adminSaveExam', { exam: { id: E, tieuDe: 'Đề thử báo lỗi', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'NGAY' }, questions: qs }));
  // mã kho không còn trong kho (báo lỗi cũ)
  w.g.appendRows_('BaoLoiCau', [{ khoa: 'L12C9B99-P1-99999', maKho: 'L12C9B99-P1-99999', examId: 'DECU', stt: 1, studentId: 'HS0001', lyDo: 'KHAC', ghiChu: '', luc: '01/12/2026 08:00:00', xuLy: '' }]);
  clearCache(w.g);
  let r = w.list({ nhom: 'BAO_LOI' });
  const by = () => Object.fromEntries(w.list({ nhom: 'BAO_LOI' }).items.map((x) => [x.ma, x]));
  let b = Object.fromEntries(r.items.map((x) => [x.ma, x]));
  assert.ok(b[E + '#3'] && b[E + '#3'].go && !b[E + '#3'].trangThai, 'câu gõ tay đã rút: go, không có nhãn "Đã đổi sau khi soát": ' + JSON.stringify(b[E + '#3']));
  assert.ok(b['L12C9B99-P1-99999'] && b['L12C9B99-P1-99999'].khongCo && !b['L12C9B99-P1-99999'].trangThai);
  // Đánh dấu Cần sửa rồi Đã soát: chạy được, ghi chữ ký rỗng, báo lỗi chuyển DA_XU_LY, mục rời nhóm
  ok(w.call('adminReviewMark', { ma: E + '#3', trangThai: 'CAN_SUA', ghiChu: 'đã rút khỏi đề' }));
  b = by();
  assert.strictEqual(b[E + '#3'].trangThai, 'CAN_SUA', 'không phải "Đã đổi sau khi soát"');
  const m = ok(w.call('adminReviewMark', { ma: [E + '#3', 'L12C9B99-P1-99999'], trangThai: 'DA_SOAT' }));
  assert.strictEqual(m.xuLy, 2);
  b = by();
  assert.ok(!b[E + '#3'] && !b['L12C9B99-P1-99999'] && b[E + '#2'], 'hai câu đã xóa rời nhóm, câu 2 còn');
  const sc = w.g._sheets.SoatCau._data().find((x) => x[0] === E + '#3');
  assert.strictEqual(String(sc[1]), '', 'chữ ký rỗng cho câu đã xóa');
  // đề bị xóa: báo lỗi câu 2 → Đã soát vẫn được
  ok(w.call('adminDeleteExam', { examId: E }));
  clearCache(w.g);
  b = by();
  assert.ok(b[E + '#2'] && b[E + '#2'].go && b[E + '#2'].trangThai === 'CAN_SUA', 'đề đã xóa: giữ dấu "Cần sửa", không thành "Đã đổi sau khi soát": ' + JSON.stringify(b[E + '#2']));
  ok(w.call('adminReviewMark', { ma: E + '#2', trangThai: 'DA_SOAT' }));
  assert.strictEqual(w.list({ nhom: 'BAO_LOI' }).tong, 0);
  // mã không có trong kho và không có báo lỗi → vẫn báo không tìm thấy
  assert.ok(/Không tìm thấy câu/.test(err(w.call('adminReviewMark', { ma: 'KHONG-CO-MA-NAO', trangThai: 'DA_SOAT' }))));
});

t('Vòng 2 (R-3, R-4) hàng kho thiếu Mã câu → LOAI "thiếu mã câu"; hai hàng trùng Mã câu → LOAI "mã câu trùng", không đánh dấu được, không có nhãn sai', () => {
  const R = K.reviewRows();
  const goc = R.rows.find((x) => x[0] === R.ma.trungA);
  const thieu = goc.slice(); thieu[0] = ''; thieu[col('Nội dung câu hỏi')] = 'Câu tự soạn không có mã.';
  const trung = goc.slice(); trung[col('Phương án A')] = 'Phương án đã sửa khác.';
  const w = world({ rows: R.rows.concat([thieu, trung]) });
  const nThieu = R.rows.length + 2, nTrung = R.rows.length + 3;
  const loai = w.list({ nhom: 'LOAI' }).items;
  const a = loai.find((x) => x.hang === nThieu);
  assert.ok(a && a.ma === '' && a.chiTiet.thieuMa && /thiếu mã câu/.test(a.lyDo), JSON.stringify(a));
  const d = loai.filter((x) => x.ma === R.ma.trungA);
  assert.strictEqual(d.length, 2, 'cả hai hàng trùng mã đều vào LOAI');
  d.forEach((x) => assert.ok(/mã câu trùng ở hàng/.test(x.lyDo) && x.chiTiet.trungMa.includes(nTrung) && !x.trangThai, JSON.stringify(x)));
  assert.ok(/trùng ở các hàng/.test(err(w.call('adminReviewMark', { ma: R.ma.trungA, trangThai: 'DA_SOAT' }))));
  // mã trùng không tạo cặp nghi trùng với chính nó / với câu khác
  assert.ok(!w.list({ nhom: 'TRUNG' }).items.some((p) => p.ma === R.ma.trungA || p.chiTiet.ma2 === R.ma.trungA));
  assert.strictEqual(w.g._stats.extWrites[w.k.khoId] || 0, 0);
});

t('Vòng 2 (G-1) trang Tổng quan trả số câu cần soát lần lập gần nhất (báo lỗi đếm thật); chưa lập lần nào → null', () => {
  const w = world();
  assert.strictEqual(ok(w.call('adminOverview')).soatDem, null);
  const r = w.list({ nhom: 'LOAI' });
  const d = ok(w.call('adminBootstrap')).overview.soatDem;
  assert.strictEqual(d.LOAI, r.dem.LOAI);
  assert.strictEqual(d.TRUNG, r.dem.TRUNG);
  assert.strictEqual(d.BAO_LOI, 0);
  w.g.appendRows_('BaoLoiCau', [{ khoa: 'X#1', maKho: '', examId: 'X', stt: 1, studentId: 'HS0001', lyDo: 'KHAC', ghiChu: '', luc: '01/12/2026 08:00:00', xuLy: '' }]);
  w.g.bumpGen_('BaoLoiCau');
  w.list({ nhom: 'LOAI', lop: 'Lớp 12' }); // có lọc: không ghi đè số đếm
  const d2 = ok(w.call('adminOverview')).soatDem;
  assert.ok(d2.BAO_LOI === 1 && d2.LOAI === r.dem.LOAI, JSON.stringify(d2));
});

t('TC-8.6 kho chỉ đọc: chạy mọi action của pha trên kho giả → 0 lần ghi vào file kho', () => {
  const w = world();
  w.g._resetStats();
  const E = manualExam(w, 3);
  const res = doExam(w, E);
  ok(w.call('reportQuestion', { resultId: res.id, stt: 1, lyDo: 'DAP_AN' }, w.sTok));
  ok(w.call('adminBankMeta', { refresh: true }));
  ['LOAI', 'TRUNG', 'KQ', 'BAO_LOI'].forEach((n) => w.list({ nhom: n, hienDaSoat: true }));
  w.notes();
  w.list({ nhom: 'LOAI', lop: 'Lớp 12', chuong: 'Chương I. Vật lí nhiệt', trang: 2 });
  ok(w.call('adminReviewMark', { ma: [w.ma.trungA, w.ma.trungB], trangThai: 'DA_SOAT' }));
  ok(w.call('adminReviewMark', { ma: w.ma.khongRoDang, trangThai: 'CAN_SUA', ghiChu: 'x' }));
  ok(w.call('adminReviewMark', { ma: E + '#1', trangThai: 'DA_SOAT' }));
  ok(w.call('adminBankList', { filter: { q: 'L12' }, caLoi: true, page: 1, size: 50 }));
  ok(w.call('adminBankToQuestions', { maKho: [w.ma.khongRoDang, w.ma.trungA], caLoi: true }));
  assert.ok(w.g._stats.openById > 0, 'đã mở kho');
  assert.strictEqual(w.g._stats.extWrites[w.k.khoId] || 0, 0, 'ghi vào kho: ' + JSON.stringify(w.g._stats.extWrites));
  assert.ok((w.g._stats.writes.SoatCau || 0) > 0 && (w.g._stats.writes.BaoLoiCau || 0) > 0, 'dấu soát / báo lỗi ở Sheet web');
});

t('Lọc theo lớp, chương; phân trang 50; nhãn tab đếm đủ 4 nhóm (GHI_CHU = null khi chưa đọc)', () => {
  const w = world();
  const all = w.list({ nhom: 'LOAI' });
  assert.strictEqual(all.size, 50);
  assert.strictEqual(all.dem.GHI_CHU, null);
  ['LOAI', 'TRUNG', 'KQ', 'BAO_LOI'].forEach((k) => assert.strictEqual(typeof all.dem[k], 'number'));
  assert.ok(all.cay.some((x) => x.lop === 'Lớp 11'));
  const l11 = w.list({ nhom: 'LOAI', lop: 'Lớp 11' });
  assert.ok(l11.items.every((x) => x.lop === 'Lớp 11'));
  const ch = w.list({ nhom: 'LOAI', chuong: 'Chương I. Vật lí nhiệt' });
  assert.ok(ch.items.length > 0 && ch.items.every((x) => x.chuong === 'Chương I. Vật lí nhiệt'));
  // phân trang: kho lớn có > 50 câu lỗi
  const big = world({ rows: variedRows(800) });
  const p1 = big.list({ nhom: 'LOAI' }), p2 = big.list({ nhom: 'LOAI', trang: 2 });
  assert.strictEqual(p1.items.length, 50);
  assert.strictEqual(p1.tong, 80);
  assert.strictEqual(p2.items.length, 30);
  assert.ok(!p2.items.some((x) => p1.items.some((y) => y.ma === x.ma)));
});

console.log(failed ? `${passed} kiểm thử đạt, ${failed} KHÔNG ĐẠT` : `${passed} kiểm thử đạt.`);
