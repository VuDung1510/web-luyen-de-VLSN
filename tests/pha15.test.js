// Test Pha 15 (người làm) — Loại đề, biệt danh, xếp hạng XP tuần, phần máy chủ. node tests/pha15.test.js
// Dữ liệu tự soạn ("Câu thử", tên học sinh giả), không có nội dung đề/kho thật, không có PIN thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 20).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3;

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; });
const TN = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap || 'A' });
const fmt = (ms) => { const d = new Date(ms + 7 * 3600e3); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };

const TEN = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Minh Chi', 'Phạm Quốc Dũng', 'Hoàng Gia Hân', 'Vũ Thu Hà', 'Đỗ Minh Khang', 'Bùi Ngọc Lan',
  'Ngô Đức Mạnh', 'Đặng Thảo Nhi', 'Mai Hoàng Phúc', 'Lý Thu Quyên', 'Tạ Minh Sơn', 'Hồ Thanh Tâm'];

function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.login = () => (w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token);
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: 'KHONG' });
  w.hs = (hoTen, lop) => { w.login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; const tok = ok(g.call('loginPin', { studentId: id, pin: g.pinOf_(g.findStudent_(id)) })).token; return { id, tok, hoTen }; };
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.qs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => TN(i, 'ABCD'[i % 4]));
  w.makeExam = (o = {}) => {
    w.login();
    const ex = Object.assign({ tieuDe: o.tieuDe || 'Đề Pha 15', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, o.ex || {});
    return ok(g.call('adminSaveExam', { token: w.tTok, exam: ex, questions: w.qs })).id;
  };
  /** Làm đề với d câu đúng (trên 8), phút làm. */
  w.exam = (eid, d, tok, phut) => {
    const s = ok(w.call('startExam', { examId: eid }, tok));
    const ans = {};
    s.questions.forEach((q, i) => { const goc = w.qs[q.stt - 1]; ans[q.stt] = i < d ? goc.dapAn : (goc.dapAn === 'A' ? 'B' : 'A'); });
    g._tua((phut || 12) * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, tok));
  };
  w.table = (name) => { const d = g._sheets[name]._data(); return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]]))); };
  w.lb = (examId, tok) => ok(w.call('leaderboard', { examId }, tok));
  return w;
}

t('TC-15.1 loại đề: mặc định / đề cũ ô trống = Kiểm tra; lưu và đọc lại 3 loại; giá trị lạ = Kiểm tra; trang cũ không gửi loaiDe thì giữ', () => {
  const w = world();
  const a = w.makeExam();
  const b = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  const c = w.makeExam({ ex: { loaiDe: 'luyen tap' } });
  const d = w.makeExam({ ex: { loaiDe: 'xyz' } });
  const ds = ok(w.g.call('adminListExams', { token: w.tTok }));
  const loai = (id) => ds.find((x) => x.id === id).loaiDe;
  assert.deepStrictEqual([loai(a), loai(b), loai(c), loai(d)], ['KIEM_TRA', 'THI_DUA', 'LUYEN_TAP', 'KIEM_TRA']);
  // trang quản trị cũ lưu lại đề b mà không gửi loaiDe → vẫn Thi đua
  ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { id: b, tieuDe: 'Đề b', trangThai: 'MO', thoiGian: 30 }, questions: w.qs }));
  assert.strictEqual(ok(w.g.call('adminGetExam', { token: w.tTok, examId: b })).exam.loaiDe, 'THI_DUA');
  const hs = ok(w.call('listExams'));
  assert.strictEqual(hs.find((x) => x.id === c).loaiDe, 'LUYEN_TAP');
  assert.ok(ok(w.call('bootstrap')).pub.features.includes('loaiDe'));
});

t('TC-15.2 Thi đua: ô lớp trống thì mọi lớp thấy và làm được; ghi lớp thì chỉ lớp đó (Q8)', () => {
  const w = world();
  const x = w.hs('Em Lớp Khác', '10A2');
  const mo = w.makeExam({ ex: { loaiDe: 'THI_DUA', lop: '' } });
  const k12 = w.makeExam({ ex: { loaiDe: 'THI_DUA', lop: '12A1, 12A2' } });
  const ids = ok(w.call('listExams', {}, x.tok)).map((e) => e.id);
  assert.ok(ids.includes(mo) && !ids.includes(k12));
  w.exam(mo, 6, x.tok);
  assert.match(err(w.call('startExam', { examId: k12 }, x.tok)), /Không tìm thấy đề/);
});

t('TC-15.3 bảng Kiểm tra: tên thật, 10 bạn đầu + dòng của em; BXH_AN_TEN rút gọn tên bạn; trước giờ đóng: choDong, không có dòng', () => {
  const w = world();
  const em = TEN.map((n) => w.hs(n));
  const now = Date.now();
  const e = w.makeExam({ ex: { ketThuc: fmt(now + 5 * 3600e3) } });
  em.forEach((x, i) => w.exam(e, 8 - (i % 8), x.tok, 10 + i));
  w.exam(e, 0, w.sTok); // HS0001 đứng cuối
  const truoc = w.lb(e);
  assert.ok(truoc.choDong, 'chưa đóng đề thì chờ');
  assert.deepStrictEqual(truoc.rows, []);
  assert.ok(truoc.me && truoc.me.diem === 0 && truoc.me.laToi);
  assert.ok(!JSON.stringify(truoc).includes('Trần Thị Bình'));
  // giáo viên luôn thấy đủ
  w.login();
  assert.ok(ok(w.g.call('leaderboard', { token: w.tTok, examId: e })).rows.length >= 15);
  w.g._tua(6 * 3600e3); clearCache(w.g);
  const sau = w.lb(e);
  assert.ok(!sau.choDong);
  assert.strictEqual(sau.loaiDe, 'KIEM_TRA');
  assert.strictEqual(sau.rows.length, 10);
  assert.strictEqual(sau.total, 15);
  assert.ok(sau.ngoai && sau.me.hang === 15 && sau.me.hoTen === 'Học Sinh Mẫu', JSON.stringify(sau.me));
  assert.ok(sau.rows.every((r) => r.hoTen && r.lop && r.studentId === undefined));
  assert.ok(sau.rows[0].diem >= sau.rows[9].diem);
  w.set({ BXH_AN_TEN: 'CO' }); clearCache(w.g);
  const an = w.lb(e);
  assert.ok(an.rows.some((r) => r.hoTen === 'Nguyễn V. An'), JSON.stringify(an.rows.map((r) => r.hoTen)));
  assert.strictEqual(an.me.hoTen, 'Học Sinh Mẫu');
  // đề Kiểm tra không có giờ đóng: hiện ngay
  const e2 = w.makeExam();
  w.exam(e2, 5, w.sTok);
  assert.ok(!w.lb(e2).choDong && w.lb(e2).rows.length === 1);
});

t('TC-15.4 bảng biệt danh (Thi đua / Luyện tập): không lớp, không mã, không tên thật; em hạng thấp vẫn có dòng của em; có nhân vật + cấp khi bật Thành tích', () => {
  const w = world();
  const em = TEN.map((n) => w.hs(n, n.length % 2 ? '12A1' : '11B3'));
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA', ketThuc: fmt(Date.now() + 9 * 3600e3) } });
  em.forEach((x, i) => w.exam(e, 8 - (i % 6), x.tok));
  w.exam(e, 0, w.sTok);
  ok(w.call('xpChon', { nhanVat: 'meo' }));
  clearCache(w.g);
  const b = w.lb(e);
  assert.strictEqual(b.loaiDe, 'THI_DUA');
  assert.ok(!b.choDong, 'Thi đua không chờ giờ đóng');
  assert.strictEqual(b.rows.length, 10); assert.strictEqual(b.total, 15);
  const json = JSON.stringify(b);
  TEN.concat(['Học Sinh Mẫu']).forEach((n) => assert.ok(!json.includes(n) && !json.includes(n.split(' ').pop() + '"'), 'lộ tên ' + n));
  assert.ok(!/HS\d{4}|"lop"|12A1|11B3|studentId|"sid"/.test(json), json.slice(0, 300));
  assert.ok(b.rows.every((r) => r.bietDanh && r.cap >= 1));
  assert.ok(b.me && b.me.laToi && b.me.hang === 15 && b.me.nhanVat === 'meo');
  // tắt Thành tích: không có nhân vật / cấp
  w.set({ CHO_THANH_TICH: 'KHONG' }); clearCache(w.g);
  assert.ok(w.lb(e).rows.every((r) => r.cap === undefined && r.nhanVat === undefined));
  const lt = w.makeExam({ ex: { loaiDe: 'LUYEN_TAP' } });
  w.exam(lt, 4, w.sTok);
  assert.ok(w.lb(lt).me.bietDanh);
});

t('TC-15.5 biệt danh — lọc: từ cấm (có dấu, không dấu, hoa, ký tự lặp); "lớn", "các" vẫn được; trùng biệt danh / tên thật; độ dài; ký tự lạ', () => {
  const w = world();
  const b = w.hs('Trần Thị Bình');
  const loi = (ten, tok) => err(w.call('bietDanhLuu', { ten }, tok));
  ['Con Lồn Lắc', 'con lon lac', 'DCM Photon', 'Fuuuuck Neutrino', 'Neutrino Đ é o', 'Photon Vcl', 'Óc Chó Lượng Tử', 'Ditme Photon'].forEach((x) => assert.match(loi(x), /không phù hợp/, x));
  ['Hạt Lớn Lao', 'Các Photon', 'Bưởi Lượng Tử'].forEach((x, i) => { const s = w.hs('Em Thử ' + 'XYZ'[i]); ok(w.call('bietDanhLuu', { ten: x }, s.tok)); });
  w.set({ BIET_DANH_TU_CAM: 'Photon Xấu, cam' });
  assert.match(loi('Photon Xấu Xa'), /không phù hợp/);
  assert.match(loi('Cam Lượng Tử'), /không phù hợp/);
  ok(w.call('bietDanhLuu', { ten: 'Neutrino Tốc Hành' }, b.tok));
  assert.match(loi('neutrino toc hanh'), /Đã có bạn/);
  assert.match(loi('Trần Thị Bình'), /Đã có bạn/);
  assert.match(loi('Bình'), /Đã có bạn/);
  assert.match(loi('ab'), /3–20/);
  assert.match(loi('Một Biệt Danh Rất Dài Quá'), /3–20/);
  assert.match(loi('Photon <b>'), /chữ tiếng Việt, số/);
  assert.match(loi('Photon 😀'), /chữ tiếng Việt, số/);
  ok(w.call('bietDanhLuu', { ten: '  Mèo   Lượng Tử 7 ' }));
  assert.strictEqual(w.g.findStudent_('HS0001').bietDanh, 'Mèo Lượng Tử 7');
  // soát Pha 15 S-1: đường vòng qua bộ lọc
  ['Fuckboy', 'Lồnto', 'vailon', 'Lôn Tốc Hành', 'Photon đit', 'Ócchó', 'l ồn photon', 'Hạt ng u', 'Photon Clgt', 'Mèo dkm', 'Điếm Lượng Tử', 'Nigger'].forEach((x) => assert.match(loi(x), /không phù hợp/, x));
  ['Nеutrino Tốc', 'ㅤㅤㅤ', 'Ｐhoton Hạt', '𝐏hoton Hạt', 'Photon\u200bHạt'].forEach((x) => assert.match(loi(x), /chữ tiếng Việt, số|3–20/, x));
  // S-12: không chặn nhầm
  const kt = w.hs('Em Kiểm Tra');
  ['Con Diều Lượng Tử', 'Gấu Đồ Ngủ', 'Rồng Long Lanh', 'Nguyên Tử Cacbon', 'Đi Tìm Photon'].forEach((x) => assert.strictEqual(w.g.bdCam_(x), false, x));
  ok(w.call('bietDanhLuu', { ten: 'Gấu Đồ Ngủ' }, kt.tok));
  // S-6: tên thật của chính em, hai chữ cuối tên bạn
  assert.match(loi('Học Sinh Mẫu'), /tên thật/);
  assert.match(loi('Thị Bình Tốc Hành'), /tên thật/);
  // giáo viên: lời báo xưng Thầy
  w.login();
  assert.match(err(w.g.call('adminBietDanhSua', { token: w.tTok, id: kt.id, ten: 'Photon Vcl' })), /Thầy chọn/);
});

t('TC-15.6 biệt danh — đổi: lần đầu không tính lượt; đổi lần hai trong tuần bị từ chối; thứ Hai đổi được; khóa; thầy sửa không tính lượt', () => {
  const w = world();
  // về sáng thứ Ba (giờ VN) để "tuần này" rõ ràng
  let now = Date.now(); while (new Date(now + 7 * 3600e3).getUTCDay() !== 2) now += DAY;
  w.g._tua(now - Date.now());
  const a = ok(w.call('bietDanhCuaEm'));
  assert.ok(!a.daChon && a.ten && a.goiY.length === 3 && a.doiTu === '');
  ok(w.call('bietDanhLuu', { ten: a.goiY[0] }));          // lần đầu
  const r2 = ok(w.call('bietDanhLuu', { ten: 'Photon Tự Đặt' })); // lần đổi trong tuần (lần đầu không tính)
  assert.ok(r2.doiTu, 'đã đổi thì có ngày đổi lại');
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Lần Ba' })), /thứ Hai/);
  w.g._tua(6 * DAY); clearCache(w.g); w.g.__MEMO();      // sang thứ Hai tuần sau
  ok(w.call('bietDanhLuu', { ten: 'Photon Lần Ba' }));
  // khóa
  w.login();
  const k = ok(w.g.call('adminBietDanhSua', { token: w.tTok, id: 'HS0001', ten: 'Tia Gamma Hiền', khoa: true }));
  assert.ok(k.bietDanhKhoa && k.bietDanhTen === 'Tia Gamma Hiền');
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Lần Tư' })), /khóa/);
  assert.ok(ok(w.call('bietDanhCuaEm')).khoa);
  // thầy bỏ khóa, xóa biệt danh → về biệt danh máy gán; em chọn lại được ngay (lần đầu)
  ok(w.g.call('adminBietDanhSua', { token: w.tTok, id: 'HS0001', ten: '', khoa: false }));
  const c = ok(w.call('bietDanhCuaEm'));
  assert.ok(!c.daChon && c.ten === w.g.bdAuto_('HS0001'));
  // thầy cũng qua lọc
  assert.match(err(w.g.call('adminBietDanhSua', { token: w.tTok, id: 'HS0001', ten: 'Photon Vcl' })), /không phù hợp/);
  // danh sách học sinh của thầy có biệt danh
  const ds = ok(w.g.call('adminListStudents', { token: w.tTok }));
  assert.ok(ds[0].bietDanhTen && 'bietDanhKhoa' in ds[0]);
  // chỉ bấm Khóa (không gửi ten) thì không đụng biệt danh
  const b2 = w.hs('Trần Văn Khoa');
  ok(w.g.call('adminBietDanhSua', { token: w.tTok, id: b2.id, ten: 'Mèo Lượng Tử' }));
  const kk = ok(w.g.call('adminBietDanhSua', { token: w.tTok, id: b2.id, khoa: true }));
  assert.ok(kk.bietDanhKhoa && kk.bietDanh === 'Mèo Lượng Tử', JSON.stringify(kk));
  // Sheets tự đổi ô "Ngày đổi biệt danh" sang ngày (dd/MM/yyyy): luật 1 lần/tuần vẫn giữ
  ok(w.g.call('adminBietDanhSua', { token: w.tTok, id: 'HS0001', ten: '', khoa: false }));
  ok(w.call('bietDanhLuu', { ten: 'Photon Lần Năm' }));
  ok(w.call('bietDanhLuu', { ten: 'Photon Lần Sáu' }));
  const d = w.g._sheets.HocSinh._data(), ci = d[0].indexOf('Ngày đổi biệt danh'), ri = d.findIndex((r) => r[0] === 'HS0001');
  const iso = d[ri][ci]; assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);
  d[ri][ci] = iso.split('-').reverse().join('/'); clearCache(w.g); w.g.__MEMO();
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Lần Bảy' })), /thứ Hai/);
  const ds2 = ok(w.g.call('adminListStudents', { token: w.tTok }));
  assert.strictEqual(ds2.find((x) => x.id === 'HS0001').bietDanhDoi, iso);
});

t('TC-15.7 biệt danh máy gán: cố định theo mã HS, không lộ tên thật, qua bộ lọc; gợi ý không trùng biệt danh đang dùng', () => {
  const w = world();
  assert.strictEqual(w.g.bdAuto_('HS0007'), w.g.bdAuto_('HS0007'));
  const set = new Set();
  for (let i = 1; i <= 200; i++) { const t = w.g.bdAuto_('HS' + String(i).padStart(4, '0')); set.add(t); assert.ok(t.length <= 20 && !w.g.bdCam_(t), t); }
  assert.ok(set.size > 150, 'đa dạng: ' + set.size);
  // soát S-2: biệt danh máy gán của các em trong Sheet không trùng nhau; S-3: phụ thuộc khóa bí mật (không suy ngược từ mã HS)
  for (let i = 0; i < 60; i++) w.hs('Bạn Số ' + i, i % 2 ? '12A1' : '12A2');
  w.g.__MEMO();
  const hs = w.g.readTable_('HocSinh').map((x) => w.g.bdTen_(x));
  assert.strictEqual(new Set(hs.map(w.g.bdKhoa_)).size, hs.length, 'trùng biệt danh máy gán');
  const props = w.g.PropertiesService.getScriptProperties(), cu = props.getProperty('SECRET');
  const ds = () => [3, 4, 5, 6, 7, 8].map((i) => w.g.bdUngVien_('HS000' + i, 0)).join('|');
  const truoc = ds();
  props.setProperty('SECRET', 'khoa-khac-' + 'x'.repeat(40)); w.g.__MEMO();
  assert.notStrictEqual(ds(), truoc, 'biệt danh máy gán phải phụ thuộc khóa bí mật');
  props.setProperty('SECRET', cu); w.g.__MEMO();
  assert.strictEqual(ds(), truoc);
  for (let i = 0; i < 20; i++) {
    const g = ok(w.call('bietDanhCuaEm')).goiY;
    assert.strictEqual(new Set(g).size, 3);
    g.forEach((x) => assert.ok(x !== w.g.bdTen_(w.g.findStudent_('HS0001'))));
  }
});

t('TC-15.8 XP tuần: lớp / trường; 0 XP và em bị khóa không vào bảng; 10 đầu + em; bạn ngay trên; 3 bạn đầu tuần trước; tắt thì từ chối', () => {
  const w = world();
  const em = TEN.map((n, i) => w.hs(n, i < 11 ? '12A1' : '12A2'));
  const e = w.makeExam();
  em.forEach((x, i) => { if (i !== 5) w.exam(e, 8 - (i % 4), x.tok); }); // em thứ 6 không làm → 0 XP
  w.exam(e, 1, w.sTok);
  clearCache(w.g);
  const lop = ok(w.call('xepHangXpTuan', { pham: 'lop' }));
  assert.strictEqual(lop.pham, 'lop');
  assert.strictEqual(lop.total, 11, 'lớp 12A1: 10 em làm bài + HS0001');
  assert.strictEqual(lop.rows.length, 10);
  assert.ok(lop.me && lop.me.laToi && lop.ngoai, JSON.stringify(lop));
  assert.ok(lop.tren >= lop.me.xpTuan);
  assert.ok(!JSON.stringify(lop).match(/HS\d{4}|Nguyễn|12A2|"lop":"12A2"/));
  const tr = ok(w.call('xepHangXpTuan', { pham: 'truong' }));
  assert.strictEqual(tr.total, 14);
  // khóa một em → biến mất khỏi bảng (sau khi hết đệm)
  w.login();
  const s0 = w.g.findStudent_(em[0].id);
  ok(w.g.call('adminSaveStudent', { token: w.tTok, student: { id: s0.id, hoTen: s0.hoTen, lop: s0.lop, ngaySinh: s0.ngaySinh, trangThai: 'KHOA' } }));
  clearCache(w.g);
  assert.strictEqual(ok(w.call('xepHangXpTuan', { pham: 'truong' })).total, 13);
  // sang tuần sau: tuần này rỗng, tuần trước có 3 bạn đầu
  w.g._tua(7 * DAY); clearCache(w.g); w.g.__MEMO();
  const sau = ok(w.call('xepHangXpTuan', { pham: 'truong' }));
  assert.strictEqual(sau.total, 0); assert.strictEqual(sau.me, null);
  assert.strictEqual(sau.truoc.length, 3);
  assert.ok(sau.truoc[0].xpTuan >= sau.truoc[1].xpTuan && sau.truoc[0].bietDanh);
  w.set({ CHO_XH_XP_TUAN: 'KHONG' });
  assert.match(err(w.call('xepHangXpTuan', { pham: 'lop' })), /tắt/);
  w.set({ CHO_XH_XP_TUAN: 'CO', CHO_THANH_TICH: 'KHONG' });
  assert.match(err(w.call('xepHangXpTuan', { pham: 'lop' })), /tắt/);
  assert.strictEqual(ok(w.call('bootstrap')).pub.xhXpTuan, false);
});

t('TC-15.9 bảng Tổng hợp: học sinh không còn (chonDe), danh sách đề có loại; thầy vẫn có', () => {
  const w = world();
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  w.exam(e, 5, w.sTok);
  const hs = w.lb('');
  assert.ok(hs.chonDe && hs.rows.length === 0);
  assert.strictEqual(hs.exams.find((x) => x.id === e).loaiDe, 'THI_DUA');
  w.login();
  const gv = ok(w.g.call('leaderboard', { token: w.tTok }));
  assert.ok(gv.rows.length === 1 && gv.rows[0].soDe === 1);
  w.set({ HIEN_BANG_XEP_HANG: 'KHONG' });
  assert.match(err(w.call('leaderboard', { examId: e })), /tắt/);
});

t('TC-15.10 nộp bài: số lần ghi Sheet không đổi theo loại đề; bảng biệt danh không ghi gì', () => {
  const w = world();
  const a = w.makeExam(), b = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  w.exam(a, 4); w.exam(b, 4);
  w.g._resetStats(); w.exam(a, 5); const kt = JSON.stringify(w.g._stats.writes);
  w.g._resetStats(); w.exam(b, 5); const td = JSON.stringify(w.g._stats.writes);
  assert.strictEqual(td, kt);
  w.g._resetStats(); w.lb(b); ok(w.call('xepHangXpTuan', { pham: 'lop' })); ok(w.call('bietDanhCuaEm'));
  assert.deepStrictEqual(w.g._stats.writes, {});
});

t('TC-15.11 Sheet cũ (chưa setup): mọi đề là Kiểm tra, bảng biệt danh dùng biệt danh máy gán; lưu biệt danh lần đầu tự thêm cột; setup thêm đủ cột', () => {
  const w = world();
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  w.exam(e, 5);
  // bỏ cột Loại đề của DeThi và 3 cột biệt danh của HocSinh
  const cut = (name, labels) => {
    const d = w.g._sheets[name]._data();
    const idx = labels.map((l) => d[0].indexOf(l)).filter((i) => i >= 0).sort((x, y) => y - x);
    d.forEach((r) => idx.forEach((i) => r.splice(i, 1)));
  };
  cut('DeThi', ['Loại đề']); cut('HocSinh', ['Biệt danh', 'Ngày đổi biệt danh', 'Khóa biệt danh']);
  clearCache(w.g); w.g.__MEMO();
  const b = w.lb(e);
  assert.strictEqual(b.loaiDe, 'KIEM_TRA');
  assert.strictEqual(ok(w.call('bietDanhCuaEm')).ten, w.g.bdAuto_('HS0001'));
  ok(w.call('bietDanhLuu', { ten: 'Photon Lặng Lẽ' }));
  assert.ok(w.g._sheets.HocSinh._data()[0].includes('Biệt danh'), 'lần ghi đầu tự thêm cột');
  clearCache(w.g); w.g.__MEMO();
  assert.strictEqual(ok(w.call('bietDanhCuaEm')).ten, 'Photon Lặng Lẽ');
  w.g.setup(); clearCache(w.g); w.g.__MEMO();
  ['Biệt danh', 'Ngày đổi biệt danh', 'Khóa biệt danh'].forEach((l) => assert.ok(w.g._sheets.HocSinh._data()[0].includes(l)));
  assert.ok(w.g._sheets.DeThi._data()[0].includes('Loại đề'));
  const set = w.table('CaiDat').map((r) => r['Khóa'] || Object.values(r)[0]);
  assert.ok(set.includes('CHO_XH_XP_TUAN') && set.includes('BIET_DANH_TU_CAM'));
});

t('TC-15.12 (khách hàng) Thi đua chỉ tính lượt đầu, Luyện tập tính lần tốt nhất; từ cấm viết tắt / đọc chữ cái', () => {
  const w = world();
  const td = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  const lt = w.makeExam({ ex: { loaiDe: 'LUYEN_TAP' } });
  [td, lt].forEach((e) => { w.exam(e, 3); w.exam(e, 8); });
  const dTd = w.lb(td).me.diem, dLt = w.lb(lt).me.diem;
  assert.ok(dTd < dLt, 'thi đua lấy lượt đầu (3 câu), luyện tập lấy lần tốt nhất (8 câu): ' + dTd + ' / ' + dLt);
  assert.strictEqual(w.lb(td).total, 1, 'một em chỉ một dòng');
  const loi = (ten) => err(w.call('bietDanhLuu', { ten }));
  ['Con Lắc Đm', 'Photon Đmmm', 'Đ M Photon', 'Đờ Mờ Photon', 'Cờ Hó Photon', 'Photon Chó', 'Photon Vãi'].forEach((x) => assert.match(loi(x), /không phù hợp/, x));
  ['Chong Chóng Photon', 'Vải Thiều Lượng Tử', 'Đậm Đà Photon', 'Sóng Vai Trò', 'Tia Cho Đi', 'Photon Vui Vai'].forEach((x) => assert.strictEqual(w.g.bdCam_(x), false, x));
});

t('TC-15.13 (chốt 16/12) thầy bấm Đóng đề sớm: bảng Kiểm tra hiện sau giờ bấm + thời gian làm bài + 2 phút; mở lại thì xóa giờ bấm', () => {
  const w = world();
  const fmt = (ms) => w.g.Utilities.formatDate(new Date(ms), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  const e = w.makeExam({ ex: { ketThuc: fmt(Date.now() + 5 * 86400e3), thoiGian: 30 } });
  w.exam(e, 6);
  assert.ok(w.lb(e).choDong, 'còn mở: chưa có bảng');
  const dong = (st) => { w.login(); const d = ok(w.g.call('adminGetExam', { token: w.tTok, examId: e })); ok(w.g.call('adminSaveExam', { token: w.tTok, exam: Object.assign(d.exam, { trangThai: st }), questions: d.questions })); };
  dong('DONG');
  const luc = w.table('DeThi').find((r) => r['Mã đề'] === e)['Thầy đóng lúc'];
  assert.ok(luc, 'ghi giờ thầy đóng');
  const cho = w.lb(e).choDong;
  assert.ok(cho && Math.abs(new Date(cho).getTime() - (new Date(luc).getTime() + 32 * 60000)) < 1000, 'bảng hiện sau giờ bấm + 30 + 2 phút: ' + cho);
  dong('DONG'); // lưu lại khi đã đóng: giữ giờ cũ
  assert.strictEqual(w.table('DeThi').find((r) => r['Mã đề'] === e)['Thầy đóng lúc'], luc);
  w.g._tua(33 * 60000);
  const b = w.lb(e);
  assert.ok(!b.choDong && b.rows.length === 1, 'quá giờ: có bảng');
  dong('MO');
  assert.strictEqual(w.table('DeThi').find((r) => r['Mã đề'] === e)['Thầy đóng lúc'], '', 'mở lại: xóa giờ bấm');
  assert.ok(w.lb(e).choDong, 'mở lại: về giờ Đóng lúc');
});

console.log(process.exitCode ? 'pha15.test: CÓ LỖI' : `pha15.test: ${passed} ca đạt`);
