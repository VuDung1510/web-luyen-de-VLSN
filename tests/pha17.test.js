// Test Pha 17 (người làm) — Thưởng điểm thi cao: Đỉnh (vinh danh lớp, khung vàng) và Bứt phá (thẻ giữ lửa, nền tên).
// node tests/pha17.test.js — dữ liệu tự soạn ("Câu thử"), không có PIN thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 30).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3, MIN = 60e3;
const pad = (n) => String(n).padStart(2, '0');
/** Giờ VN dạng dd/MM/yyyy HH:mm */
const vn = (ms) => { const d = new Date(ms + 7 * 3600e3); return pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; });

function world() {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  const login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  login();
  w.set = (o) => { login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG' });
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.hs = (hoTen, lop) => { login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; return w.relog({ id }); };
  w.a = w.relog({ id: 'HS0001' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, h) => g.call(a, Object.assign({ token: (h || w.a).tok }, b || {}));
  w.gv = (a, b) => { login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  const tn = (i) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: 'ABCD'[i % 4], loiGiai: 'Lời giải thử ' + i });
  w.qs20 = Array.from({ length: 20 }, (_, i) => tn(i + 1));
  /** Đề: o.loai (KIEM_TRA), o.n (số câu, 20), o.ketThuc (ms; mặc định không có giờ đóng). */
  w.makeExam = (o = {}) => {
    login();
    const qs = w.qs20.slice(0, o.n || 20);
    return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'Kiểm tra thử', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'SAU_HAN', loaiDe: o.loai || 'KIEM_TRA', ketThuc: o.ketThuc ? vn(o.ketThuc) : '', soLanLam: 5 }, questions: qs })).id;
  };
  /** Làm đề, sai `sai` câu đầu (20 câu: mỗi câu sai trừ 0,5 điểm). o.tua (phút, 12), o.roi (số lần rời trang). */
  w.lam = (eid, h, sai = 0, o = {}) => {
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, h));
    const ans = {};
    s.questions.forEach((q) => { const d = w.qs20[q.stt - 1].dapAn; ans[q.stt] = q.stt <= sai ? (d === 'A' ? 'B' : 'A') : d; });
    g._tua((o.tua == null ? 12 : o.tua) * MIN);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans, roiTrang: o.roi ? { n: o.roi, s: 30 } : undefined }, h));
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = (sid) => w.table('ThanhTich').find((x) => x['Mã HS'] === sid) || {};
  w.td = () => w.table('ThuongDiem');
  w.log = (sid) => w.table('NhatKyXP').filter((x) => x['Mã HS'] === sid);
  w.now = () => g.Date.now();
  w.me = (h) => { clearCache(g); g.__MEMO(); return ok(w.call('xpMe', {}, h)); };
  // 09:00 giờ VN hôm sau
  const vnNow = new Date(w.now() + 7 * 3600e3);
  g._tua(DAY - ((vnNow.getUTCHours() * 60 + vnNow.getUTCMinutes()) * 60e3 + vnNow.getUTCSeconds() * 1e3 + vnNow.getUTCMilliseconds()) + 9 * 3600e3);
  clearCache(g);
  return w;
}

console.log('Pha 17 — Thưởng điểm thi cao (máy chủ):');

t('Cấu hình: 1.18.x+, features "thuongDiem", trang ThuongDiem, cột nenTen, 4 cài đặt sửa được, kiểm tra mốc', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('thuongDiem'));
  assert.match(p.version, /^1\.(1[89]|2\d)\./);
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-4)[0], 'Nền tên (JSON)');
  assert.deepStrictEqual(w.g._sheets.ThuongDiem._data()[0].slice(0, 6), ['Mã', 'Lúc', 'Mã đề', 'Mã HS', 'Mã bài', 'Mức']);
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.strictEqual(cd.CHO_THUONG_DIEM_CAO, 'CO'); assert.strictEqual(cd.DINH_DIEM, '8.5'); assert.strictEqual(cd.DINH_TOP, '3'); assert.strictEqual(cd.BUT_PHA_DIEM, '1');
  const s = ok(w.gv('adminGetSettings')).map((x) => x.khoa);
  ['CHO_THUONG_DIEM_CAO', 'DINH_DIEM', 'DINH_TOP', 'BUT_PHA_DIEM'].forEach((k) => assert.ok(s.includes(k), k));
  assert.match(err(w.gv('adminSaveSettings', { settings: { DINH_DIEM: '11' } })), /Mốc điểm Đỉnh/);
  assert.match(err(w.gv('adminSaveSettings', { settings: { DINH_TOP: '2.5' } })), /Top của lớp/);
  assert.match(err(w.gv('adminSaveSettings', { settings: { BUT_PHA_DIEM: '0' } })), /Mốc Bứt phá/);
  w.set({ DINH_DIEM: '8,75' });
  assert.ok(w.g._props.THUONG_TU, 'setup ghi mốc THUONG_TU');
});

t('TC-17.1 bài được xét: Thi đua / Luyện tập / Kiểm tra dưới 20 câu không xét; lượt 2, rời trang 3 lần, quá nhanh, nộp sau lúc bảng mở thì không thưởng', () => {
  const w = world();
  ['THI_DUA', 'LUYEN_TAP'].forEach((loai) => { const r = w.lam(w.makeExam({ loai }), w.a, 0); assert.strictEqual(r.xp.thuong, undefined, loai); });
  assert.strictEqual(w.lam(w.makeExam({ n: 19 }), w.a, 0).xp.thuong, undefined, '19 câu');
  const e = w.makeExam();
  const r1 = w.lam(e, w.a, 3);
  assert.strictEqual(r1.xp.thuong.moc, 8.5, 'đề Kiểm tra đầu tiên là mốc');
  assert.ok(r1.xp.thuong.dinhCho, 'từ 8,5 thì báo trước mốc Đỉnh');
  assert.deepStrictEqual(w.lam(e, w.a, 0).xp.thuong, { luot2: true });
  const b = w.hs('Bạn Rời Trang');
  assert.deepStrictEqual(w.lam(w.makeExam(), b, 0, { roi: 3 }).xp.thuong, { khong: 'ROI_TRANG' });
  const r2 = w.lam(w.makeExam(), b, 0, { roi: 2 }).xp.thuong;
  assert.ok(r2 && !r2.khong && r2.dinhCho != null, 'rời trang 2 lần vẫn xét');
  const c = w.hs('Bạn Làm Nhanh');
  assert.deepStrictEqual(w.lam(w.makeExam(), c, 0, { tua: 3 }).xp.thuong, { khong: 'IT_GIO' });
  // nộp sau lúc bảng mở (giờ đóng + 30 + 2 phút)
  const d = w.hs('Bạn Nộp Muộn');
  const e2 = w.makeExam({ ketThuc: w.now() + 2 * MIN });
  assert.deepStrictEqual(w.lam(e2, d, 0, { tua: 40 }).xp.thuong, { khong: 'NOP_MUON' });
  assert.strictEqual(w.td().filter((r) => r['Mức'] === 'BUT_PHA').length, 0, 'không có Bứt phá nào');
});

t('TC-17.2 Bứt phá: +1 điểm đúng mốc có, dưới không; +1 thẻ (lên 3), túi đầy; nền mở lần lượt; phát thẻ tuần sau không kéo 3 về 2', () => {
  const w = world();
  const sid = w.a.id;
  const r0 = w.lam(w.makeExam(), w.a, 7); // 6,5
  assert.strictEqual(r0.xp.thuong.moc, 6.5);
  assert.strictEqual(+w.tt(sid)['Thẻ giữ lửa còn'], 1, 'tuần đầu có 1 thẻ');
  const r1 = w.lam(w.makeExam(), w.a, 5); // 7,5 = 6,5 + 1
  assert.deepStrictEqual(r1.xp.thuong.butPha, { tu: 6.5, len: 7.5, the: 1, day: false, theCon: 2, nen: 'binhMinh' });
  const r2 = w.lam(w.makeExam(), w.a, 6); // 7,0 < 7,5 + 1
  assert.ok(!r2.xp.thuong || !r2.xp.thuong.butPha, '7,0 chưa đủ +1');
  const r3 = w.lam(w.makeExam(), w.a, 3); // 8,5
  assert.deepStrictEqual(r3.xp.thuong.butPha, { tu: 7.5, len: 8.5, the: 1, day: false, theCon: 3, nen: 'daiDuong' });
  assert.ok(r3.xp.thuong.dinhCho != null);
  const r4 = w.lam(w.makeExam(), w.a, 0); // 10
  assert.deepStrictEqual(r4.xp.thuong.butPha, { tu: 8.5, len: 10, the: 0, day: true, theCon: 3, nen: 'rungThong' });
  assert.strictEqual(+w.tt(sid)['Thẻ giữ lửa còn'], 3);
  assert.deepStrictEqual(JSON.parse(w.tt(sid)['Nền tên (JSON)']).mo, ['binhMinh', 'daiDuong', 'rungThong']);
  assert.strictEqual(w.td().filter((r) => r['Mức'] === 'BUT_PHA' && r['Mã HS'] === sid).length, 3);
  assert.ok(!w.log(sid).some((x) => /DINH|BUT/.test(x['Loại'])), 'không cộng XP cho thưởng');
  w.g._tua(8 * DAY);
  const me = w.me();
  assert.strictEqual(me.chuoi.theCon >= 1, true);
  // sang tuần mới, chưa học: thẻ vẫn ≥ số trước (không bị kéo về 2 khi chưa dùng)
  const v = w.g.chuoiParse_({ theGiu: 3, tuanThe: '2026-01-05', ngayHoc: '2026-01-05', chuoi: 1 });
  w.g.chuoiPhat_(v, w.now());
  assert.strictEqual(v.the, 3, 'phát thẻ tuần mới không kéo 3 về 2');
  const v2 = w.g.chuoiParse_({ theGiu: 1, tuanThe: '2026-01-05' });
  w.g.chuoiPhat_(v2, w.now());
  assert.strictEqual(v2.the, 2, 'thẻ thường vẫn dừng ở 2');
});

t('TC-17.2b nền tên: chọn nền đã mở, nền chưa mở bị từ chối, bỏ nền; đủ 8 nền thì chỉ còn thẻ', () => {
  const w = world();
  const sid = w.a.id;
  w.lam(w.makeExam(), w.a, 10); // 5,0 mốc
  w.lam(w.makeExam(), w.a, 8); // 6,0 → binhMinh
  assert.match(err(w.call('nenTenChon', { nen: 'daiDuong' })), /chưa mở/);
  assert.deepStrictEqual(ok(w.call('nenTenChon', { nen: 'binhMinh' })), { nen: 'binhMinh' });
  assert.strictEqual(w.me().td.nen, 'binhMinh');
  ok(w.call('nenTenChon', { nen: '' }));
  assert.strictEqual(w.me().td.nen, '');
  // đã mở đủ 8 nền
  const row = w.g._sheets.ThanhTich._data();
  const h = row[0], i = row.findIndex((r) => r[0] === sid);
  row[i][h.indexOf('Nền tên (JSON)')] = JSON.stringify({ mo: ['binhMinh', 'daiDuong', 'rungThong', 'hoangHon', 'cucQuang', 'dungNham', 'thienHa', 'cauVong'], chon: 'cauVong' });
  clearCache(w.g); w.g.__MEMO();
  const r = w.lam(w.makeExam(), w.a, 6); // 7,0 ≥ 6,0 + 1
  assert.strictEqual(r.xp.thuong.butPha.nen, '');
  assert.strictEqual(JSON.parse(w.tt(sid)['Nền tên (JSON)']).chon, 'cauVong', 'giữ nền đang chọn');
});

t('TC-17.3 Đỉnh theo điểm: 8,5 có, 8,0 không; trước lúc bảng mở chưa có; sau lúc mở có, đúng 7 ngày; hộp chúc mừng của em', () => {
  const w = world();
  const b = w.hs('Trần Bình');
  const e = w.makeExam({ tieuDe: 'Kiểm tra giữa kỳ', ketThuc: w.now() + 60 * MIN });
  w.lam(e, w.a, 3); // 8,5
  w.lam(e, b, 4); // 8,0
  w.g._tua(60 * MIN); // giờ đóng + 24 phút: bảng chưa mở
  let me = w.me();
  assert.strictEqual(me.td.de.length, 0, 'chưa tới lúc bảng mở');
  assert.strictEqual(me.td.vang, false);
  assert.strictEqual(w.td().length, 0);
  w.g._tua(10 * MIN); // qua giờ đóng + 32 phút
  me = w.me();
  assert.strictEqual(me.td.de.length, 1);
  assert.strictEqual(me.td.de[0].tieuDe, 'Kiểm tra giữa kỳ');
  assert.deepStrictEqual(me.td.de[0].ds.map((x) => [x.toi, x.lyDo, x.diem]), [[true, 'DIEM', 8.5]]);
  assert.strictEqual(me.td.vang, true);
  assert.strictEqual(me.td.moi.length, 1);
  assert.strictEqual(me.td.dinhLan, 1);
  const mb = w.me(b);
  assert.strictEqual(mb.td.vang, false);
  assert.strictEqual(mb.td.de[0].ds[0].ten, 'Học Sinh Mẫu', 'bạn cùng lớp thấy tên thật');
  assert.strictEqual(mb.td.moi.length, 0);
  w.g._tua(7 * DAY);
  me = w.me();
  assert.strictEqual(me.td.de.length, 0, 'hết 7 ngày');
  assert.strictEqual(me.td.vang, false);
  assert.strictEqual(me.td.dinhLan, 1, 'vẫn đếm số lần Đỉnh');
});

t('TC-17.4 Đỉnh top 3: lớp 9 bài không xét top, lớp 10 bài có; bằng hạng cùng đạt; mỗi lớp xếp riêng; xét đúng một lần', () => {
  const w = world();
  const e = w.makeExam({ ketThuc: w.now() + 400 * MIN });
  // 12A1: 10 bài (HS mẫu + 9 bạn), điểm 8,0 · 7,5 · 7,5 · 7,0 · … ; 12A2: 9 bài
  const sai12A1 = [4, 5, 5, 6, 7, 8, 9, 10, 11, 12];
  const a1 = [w.a].concat(Array.from({ length: 9 }, (_, i) => w.hs('Lớp Một ' + (i + 1), '12A1')));
  a1.forEach((h, i) => w.lam(e, h, sai12A1[i]));
  const a2 = Array.from({ length: 9 }, (_, i) => w.hs('Lớp Hai ' + (i + 1), '12A2'));
  a2.forEach((h, i) => w.lam(e, h, 2 + i)); // 9,0 · 8,5 · 8,0 …
  w.g._tua(400 * MIN);
  w.me();
  w.me(a2[0]); // gọi hai lần vẫn một dòng XET
  const rows = w.td();
  assert.strictEqual(rows.filter((r) => r['Mức'] === 'XET').length, 1);
  const dinh = rows.filter((r) => r['Mức'] === 'DINH');
  const by = (sid) => dinh.find((r) => r['Mã HS'] === sid);
  assert.strictEqual(String(by(w.a.id)['Hạng lớp']), '1');
  assert.strictEqual(by(w.a.id)['Lý do / điểm cũ'], 'TOP');
  assert.strictEqual(String(by(w.a.id)['Số bài của lớp']), '10');
  assert.ok(by(a1[1].id) && by(a1[2].id), 'hai bạn bằng điểm hạng 2 cùng đạt');
  assert.strictEqual(String(by(a1[1].id)['Hạng lớp']), '2');
  assert.ok(!by(a1[3].id), 'hạng 4 không đạt');
  // 12A2 có 9 bài: chỉ ai từ 8,5 mới Đỉnh (9,0 và 8,5), không xét top
  assert.deepStrictEqual(a2.filter((h) => by(h.id)).map((h) => by(h.id)['Lý do / điểm cũ']), ['DIEM', 'DIEM']);
  assert.strictEqual(dinh.length, 5);
});

t('TC-17.5 vinh danh: chỉ cùng lớp; BXH_AN_TEN viết tắt; em tự ẩn thì bạn không thấy, em vẫn có khung; không lộ mã HS', () => {
  const w = world();
  const b = w.hs('Nguyễn Văn Bình', '12A1');
  const c = w.hs('Lê Thị Cúc', '12A2');
  const e = w.makeExam({ ketThuc: w.now() + 60 * MIN });
  w.lam(e, b, 2); w.lam(e, c, 1);
  w.g._tua(80 * MIN);
  let v = w.me().td;
  assert.deepStrictEqual(v.de[0].ds.map((x) => x.ten), ['Nguyễn Văn Bình'], 'không thấy bạn lớp 12A2');
  assert.ok(!/HS0/.test(JSON.stringify(v)), 'không có mã học sinh');
  w.set({ BXH_AN_TEN: 'CO' });
  v = w.me().td;
  assert.notStrictEqual(v.de[0].ds[0].ten, 'Nguyễn Văn Bình');
  assert.match(v.de[0].ds[0].ten, /Nguyễn/);
  assert.strictEqual(w.me(b).td.de[0].ds[0].ten, 'Nguyễn Văn Bình', 'em thấy tên mình đủ');
  w.set({ BXH_AN_TEN: 'KHONG' });
  ok(w.call('vinhDanhAn', { an: true }, b));
  v = w.me().td;
  assert.strictEqual(v.de.length, 0, 'em ẩn tên thì bạn không thấy');
  const vb = w.me(b).td;
  assert.strictEqual(vb.vang, true, 'vẫn giữ khung vàng');
  assert.strictEqual(vb.an, true);
  assert.strictEqual(vb.de[0].ds[0].toi, true, 'em vẫn thấy mình');
  ok(w.call('vinhDanhAn', { an: false }, b));
  assert.strictEqual(w.me().td.de.length, 1);
});

t('TC-17.6 khung vàng và nền tên ở nhóm, XP tuần, bảng Thi đua; hết 7 ngày thì hết khung', () => {
  const w = world();
  const b = w.hs('Phạm Bạn Nhóm');
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  ok(w.call('nhomVao', { ma: v.ma }, b));
  w.lam(w.makeExam(), w.a, 10); // mốc 5,0
  const e = w.makeExam({ ketThuc: w.now() + 60 * MIN });
  w.lam(e, w.a, 2); // 9,0: Bứt phá (binhMinh) + Đỉnh
  ok(w.call('nenTenChon', { nen: 'binhMinh' }));
  const td = w.makeExam({ loai: 'THI_DUA' });
  w.lam(td, b, 5); w.lam(td, w.a, 6);
  w.g._tua(70 * MIN);
  const ng = (d) => d.ban.find((x) => x.toi === false);
  let nb = ok(w.call('nhomCuaEm', {}, b)); clearCache(w.g); w.g.__MEMO();
  nb = ok(w.call('nhomCuaEm', {}, b));
  assert.strictEqual(ng(nb).vang, true);
  assert.strictEqual(ng(nb).nen, 'binhMinh');
  assert.ok(!nb.ban.find((x) => x.toi).vang, 'bạn không Đỉnh thì không có khung');
  clearCache(w.g); w.g.__MEMO();
  const xh = ok(w.call('xepHangXpTuan', {}, b));
  const me = xh.rows.find((r) => r.bietDanh && !r.laToi);
  assert.ok(!me.vang, 'bảng biệt danh: không khung vàng của bạn khác (thầy chốt 22/12)'); assert.strictEqual(me.nen, 'binhMinh');
  clearCache(w.g); w.g.__MEMO();
  assert.strictEqual(ok(w.call('xepHangXpTuan', {})).rows.find((r) => r.laToi).vang, true, 'em vẫn thấy khung của mình');
  assert.strictEqual(w.me().td.vang, true);
  clearCache(w.g); w.g.__MEMO();
  const bd = ok(w.call('leaderboard', { examId: td }, b));
  const ra = bd.rows.find((r) => !r.laToi);
  assert.ok(!ra.vang); assert.strictEqual(ra.nen, 'binhMinh');
  w.g._tua(8 * DAY);
  clearCache(w.g); w.g.__MEMO();
  nb = ok(w.call('nhomCuaEm', {}, b));
  assert.ok(!ng(nb).vang, 'hết 7 ngày');
  assert.strictEqual(ng(nb).nen, 'binhMinh', 'nền tên giữ');
});

t('TC-17.7 thầy: danh sách Đỉnh / Bứt phá / không xét; bỏ Đỉnh thì rời vinh danh và mất khung; bỏ Bứt phá giữ thẻ, nền; học sinh không gọi được', () => {
  const w = world();
  const b = w.hs('Đặng Rời Trang');
  w.lam(w.makeExam(), w.a, 8); // 6,0 mốc
  const e = w.makeExam({ ketThuc: w.now() + 60 * MIN, tieuDe: 'KT giữa kỳ' });
  w.lam(e, w.a, 3); // 8,5: Bứt phá + Đỉnh
  w.lam(e, b, 0, { roi: 4 });
  let d = ok(w.gv('adminThuongDe', { examId: e }));
  assert.strictEqual(d.daXet, false); assert.strictEqual(d.dinh.length, 0);
  w.g._tua(20 * MIN);
  assert.strictEqual(d.butPha.length, 1); assert.strictEqual(d.butPha[0].tu, 6);
  assert.deepStrictEqual(d.khongXet.map((x) => [x.hoTen, x.lyDo, x.roiTrang]), [['Đặng Rời Trang', 'ROI_TRANG', 4]]);
  w.g._tua(60 * MIN);
  d = ok(w.gv('adminThuongDe', { examId: e }));
  assert.strictEqual(d.daXet, true);
  assert.deepStrictEqual(d.dinh.map((x) => [x.hoTen, x.lyDo]), [['Học Sinh Mẫu', 'DIEM']]);
  assert.match(err(w.call('adminThuongBo', { id: d.dinh[0].id })), /./);
  const the = +w.tt(w.a.id)['Thẻ giữ lửa còn'];
  ok(w.gv('adminThuongBo', { id: d.butPha[0].id }));
  ok(w.gv('adminThuongBo', { id: d.dinh[0].id }));
  const me = w.me();
  assert.strictEqual(me.td.vang, false); assert.strictEqual(me.td.de.length, 0);
  assert.strictEqual(+w.tt(w.a.id)['Thẻ giữ lửa còn'], the, 'không thu thẻ');
  assert.deepStrictEqual(me.td.nenMo, ['binhMinh'], 'không thu nền');
  d = ok(w.gv('adminThuongDe', { examId: e }));
  assert.ok(d.dinh[0].bo && d.butPha[0].bo);
  ok(w.gv('adminThuongBo', { id: d.dinh[0].id, bo: false }));
  assert.strictEqual(w.me().td.vang, true, 'trả lại thưởng');
  const ov = ok(w.gv('adminOverview'));
  assert.deepStrictEqual([ov.thuong.dinh, ov.thuong.butPha], [1, 0]);
});

t('TC-17.8 tắt công tắc / tắt Thành tích: không xét, không trả; đề có bảng mở trước mốc dán bản mới không xét Đỉnh', () => {
  const w = world();
  w.set({ CHO_THUONG_DIEM_CAO: 'KHONG' });
  w.lam(w.makeExam(), w.a, 10);
  const r = w.lam(w.makeExam(), w.a, 0);
  assert.strictEqual(r.xp.thuong, undefined);
  assert.strictEqual(w.me().td, undefined);
  assert.match(err(w.call('nenTenChon', { nen: '' })), /tắt/);
  assert.strictEqual(w.td().length, 0);
  w.set({ CHO_THUONG_DIEM_CAO: 'CO' });
  // mốc dán bản mới ở tương lai: đề có bảng mở trước mốc không xét
  w.g._props.THUONG_TU = String(w.now() + 10 * DAY);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, w.hs('Bạn Mốc'), 0);
  w.g._tua(60 * MIN);
  assert.strictEqual(w.me().td.de.length, 0);
  assert.strictEqual(w.td().filter((x) => x['Mức'] === 'XET').length, 0);
  assert.strictEqual(ok(w.gv('adminThuongDe', { examId: e })).truocMoc, true);
  w.set({ CHO_THANH_TICH: 'KHONG' });
  assert.strictEqual(w.me().td, undefined);
});

t('TC-17.9 nộp bài không có Bứt phá: không ghi ThuongDiem; trang tính ThanhTich cũ (thiếu cột nenTen) vẫn chạy, lần ghi đầu thêm cột', () => {
  const w = world();
  const tt = w.g._sheets.ThanhTich._data();
  tt.forEach((r) => r.splice(r.length - 4, 4)); // bỏ cột nenTen và 3 cột thêm sau nó (Pha 18, 19, 23)
  delete w.g._sheets.ThuongDiem;
  clearCache(w.g); w.g.__MEMO();
  w.lam(w.makeExam(), w.a, 8); // mốc
  assert.ok(!w.g._sheets.ThuongDiem, 'không ghi ThuongDiem khi không có thưởng');
  assert.strictEqual(w.me().td.nen, '');
  w.lam(w.makeExam(), w.a, 4); // Bứt phá
  assert.strictEqual(w.td().length, 1);
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-4)[0], 'Nền tên (JSON)');
});

t('TC-17.10 sau soát code: bắt đầu sát giờ đóng vẫn xét (G-1); Đúng/Sai bỏ trống không tính đã làm (G-1b); nộp quá giờ không thưởng (G-2); tắt bảng xếp hạng thì ẩn bạn ở vinh danh (G-3); hai lượt cùng đề một Bứt phá (G-6); không lồng khóa (G-4)', () => {
  const w = world();
  // G-1a: đề đóng sau 9 phút, em làm 8 phút → nghiêm túc theo thời gian thật của lượt
  const r1 = w.lam(w.makeExam({ ketThuc: w.now() + 9 * MIN }), w.a, 3, { tua: 8 }).xp;
  assert.ok(r1.thuong && !r1.thuong.khong && r1.thuong.moc === 8.5, JSON.stringify(r1.thuong));
  // G-1b: 10 câu Đúng/Sai bỏ trống ("____") + 2 câu TN trống → làm 8/20 câu
  const ct = Array.from({ length: 20 }, (_, i) => (i < 10 ? { s: i + 1, l: 'DS', a: '____', c: 0 } : { s: i + 1, l: 'TN', a: i < 12 ? '' : 'A', c: 1 }));
  assert.strictEqual(w.g.tdHopLe_({ tongCau: 20, roiTrang: '', nopLuc: '', thoiGianGiay: 900, chiTiet: JSON.stringify(ct) }, { thoiGian: 30, ketThuc: '' }, 0), 'IT_CAU');
  ct.slice(0, 10).forEach((d) => { d.a = 'ĐSĐS'.replace(/Đ/g, 'D'); });
  assert.strictEqual(w.g.tdHopLe_({ tongCau: 20, roiTrang: '', nopLuc: '', thoiGianGiay: 900, chiTiet: JSON.stringify(ct) }, { thoiGian: 30, ketThuc: '' }, 0), '');
  // G-2: đề 30 phút, nộp sau 40 phút
  const b = w.hs('Bạn Nộp Muộn');
  assert.deepStrictEqual(w.lam(w.makeExam(), b, 0, { tua: 40 }).xp.thuong, { khong: 'QUA_GIO' });
  // G-3: Đỉnh của b ở một đề khác, thầy tắt bảng xếp hạng
  const c = w.hs('Bạn Lên Đỉnh');
  const e = w.makeExam({ ketThuc: w.now() + 60 * MIN });
  w.lam(e, c, 1);
  w.g._tua(100 * MIN);
  assert.ok(w.me().td.de.some((g) => g.ds.some((x) => x.ten === 'Bạn Lên Đỉnh')), 'bảng bật: thấy bạn');
  w.set({ HIEN_BANG_XEP_HANG: 'KHONG' });
  const v = w.me().td;
  assert.strictEqual(v.de.length, 0); assert.strictEqual(v.anBang, true);
  const vc = w.me(c).td;
  assert.strictEqual(vc.vang, true, 'em vẫn có khung vàng'); assert.strictEqual(vc.moi.length, 1, 'em vẫn được chúc mừng');
  w.set({ HIEN_BANG_XEP_HANG: 'CO' });
  // G-6: hai lượt cùng đề mở song song (hai tab), nộp gần như cùng lúc → một lần Bứt phá
  const d = w.hs('Bạn Hai Tab');
  w.lam(w.makeExam(), d, 8); // mốc 6,0
  const e2 = w.makeExam();
  const s1 = ok(w.call('startExam', { examId: e2, mucTieu: '' }, d)), s2 = ok(w.call('startExam', { examId: e2, mucTieu: '' }, d));
  const ans = {}; s1.questions.forEach((q) => { ans[q.stt] = w.qs20[q.stt - 1].dapAn; });
  w.g._tua(12 * MIN);
  const x1 = ok(w.call('submitExam', { attemptToken: s1.attemptToken, answers: ans }, d)).xp.thuong;
  assert.ok(x1.butPha, 'lượt 1 Bứt phá');
  const nBp = w.td().filter((r) => r['Mức'] === 'BUT_PHA' && r['Mã HS'] === d.id).length;
  assert.strictEqual(nBp, 1);
  assert.strictEqual(w.g.tdButPhaGhi_({ id: d.id }, { ch: null }, null, { examId: e2, rid: 'X', lop: '12A1', diem: 10, tu: 6 }, w.now()), null, 'đã có dòng Bứt phá của đề này → không ghi lần 2');
  assert.ok(s2.attemptToken);
  // G-4: đề tới giờ xét đúng lúc em tạo nhóm → không gọi withLock_ lồng nhau
  w.set({ CHO_NHOM: 'CO', NHOM_TU_LAP: 'CO' });
  const e3 = w.makeExam({ ketThuc: w.now() + 40 * MIN });
  w.lam(e3, b, 0);
  w.g._tua(80 * MIN);
  let sau = 0, max = 0;
  const L = w.g.LockService.getScriptLock;
  w.g.LockService.getScriptLock = () => ({ waitLock: () => { sau++; max = Math.max(max, sau); }, releaseLock: () => { sau--; } });
  let rn;
  try { w.g.__MEMO(); clearCache(w.g); rn = w.call('nhomTao', { ten: (w.g.NHOM_TEN || [])[0] }, b); } finally { w.g.LockService.getScriptLock = L; }
  assert.ok(rn.ok, rn.error);
  assert.strictEqual(max, 1, 'độ sâu khóa ' + max);
  assert.ok(w.me(b).td.vang, 'lượt gọi sau xét Đỉnh như thường');
});

console.log(passed + ' ca đạt' + (process.exitCode ? ', CÓ LỖI' : ''));
