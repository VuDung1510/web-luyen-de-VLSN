// Kiểm thử độc lập Pha 19 (vai KIỂM THỬ) — máy chủ: thử thách tháng, thử thách lớp. node tests/pha19-kiem-thu.test.js
// Ca viết từ docs/spec/pha-19-thu-thach.md (Q1–Q8, mục 10, 11), không chép ca của pha19.test.js. Mã ca K19-….
// Ca kiểm một lỗi đã báo ghi mã KT-…; GHI_NHAN=1 thì chỉ in ra, không tính trượt (mặc định: tính trượt).
// Biến môi trường: ONLY=<chuỗi tên ca>; CODE_PATH=<Code.gs khác>; BASE_CODE=<Code.gs trước Pha 19> (mặc định git show d9c8652).
// Dữ liệu tự soạn (kho giả tests/fixtures/kho-gia.js, tên học sinh giả); không có PIN hay nội dung đề thật.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let dat = 0, truot = 0;
const ghiNhan = [];
function t(ten, fn, maLoi) {
  if (process.env.ONLY && !ten.includes(process.env.ONLY)) return;
  try { fn(); dat++; console.log('  ✓ ' + ten); } catch (e) {
    const s = String(e.stack || e).split('\n').slice(0, maLoi ? 7 : 14).join('\n    ');
    if (maLoi && process.env.GHI_NHAN) { ghiNhan.push(maLoi); console.log('  ! GHI NHẬN ' + maLoi + ' — ' + ten + '\n    ' + s); return; }
    truot++; process.exitCode = 1; console.error('  ✗ ' + (maLoi ? maLoi + ' — ' : '') + ten + '\n    ' + s);
  }
}
const tLoi = (ma, ten, fn) => t(ten, fn, ma);

const DAY = 86400e3, PHUT = 60e3, GIO = 3600e3;
const J = JSON.stringify, eq = assert.strictEqual;
const same = (a, b, m) => assert.deepStrictEqual(JSON.parse(J(a)), b, m);
const p2 = (n) => String(n).padStart(2, '0');
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const err = (r) => { assert.ok(!r.ok, 'lẽ ra phải báo lỗi'); return r.error; };
const giai = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const cot = (n) => K.HEADER.indexOf(n);
const vn = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const TT = 'Thử thách (JSON)';

let baseCode = process.env.BASE_CODE || '';
function codeCu() { // Code.gs 1.19.5, ngay trước Pha 19
  if (!baseCode) {
    baseCode = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kt19-')), 'Code-cu.gs');
    fs.writeFileSync(baseCode, execFileSync('git', ['show', 'd9c8652:apps-script/Code.gs'], { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }));
    process.on('exit', () => { try { fs.rmSync(path.dirname(baseCode), { recursive: true }); } catch (e) { /* bỏ qua */ } });
  }
  return baseCode;
}

/** Thế giới thử: đồng hồ ở o.luc (giờ VN, mặc định 2027-01-04 09:00), lớp 12A1 có o.em em, 12A2 có o.em2 em. */
function the(o = {}) {
  const g = createContext({ quiet: true, codePath: o.code || process.env.CODE_PATH || undefined });
  vm.runInContext(`(function(){ var RD = Date, off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__tua = function(ms){ off += ms; }; })()`, g);
  g.setup();
  const w = { g, giuDem: false };
  w.now = () => g.Date.now();
  w.xoa = () => { if (g.__MEMO) g.__MEMO(); if (!w.giuDem) Object.keys(g._cache).forEach((k) => { if (!/^(xpo_|p_|pt_|att_)/.test(k)) delete g._cache[k]; }); };
  w.xoaHet = () => { Object.keys(g._cache).forEach((k) => delete g._cache[k]); if (g.__MEMO) g.__MEMO(); };
  w.tua = (ms) => { g.__tua(ms); g._clock.advance(ms); };
  /** Đặt đồng hồ tới giờ Việt Nam: ('2027-01-31', 23, 59) */
  w.toi = (d, h = 9, m = 0) => { w.tua(Date.parse(d + 'T00:00:00Z') + (h - 7) * GIO + m * PHUT - w.now()); };
  w.ngay = (n = 0) => new Date(w.now() + 7 * GIO + n * DAY).toISOString().slice(0, 10);
  const mk = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  let gTok = '';
  w.gv = (a, b) => {
    w.xoa(); let r = gTok ? g.call(a, Object.assign({ token: gTok }, b)) : { error: 'AUTH' };
    if (!r.ok && /^AUTH|hết hạn|đăng nhập/i.test(r.error)) { gTok = ok(g.call('loginAdminPassword', { password: mk })).token; r = g.call(a, Object.assign({ token: gTok }, b)); }
    return r;
  };
  w.set = (s) => ok(w.gv('adminSaveSettings', { settings: s }));
  w.toi((o.luc || '2027-01-04').slice(0, 10));
  w.set(Object.assign({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG', CHO_NHOM: 'KHONG', CHO_LUYEN_TAP: 'CO', BAT_SO_TAY: 'CO' }, o.set));
  ok(w.gv('adminDeleteExam', { examId: 'DEMAU' }));
  const rows = [], them = (n, phan, dap) => { for (let i = 0; i < n; i++) rows.push(K.row({ phan, cau: i + 1, ch: i % 3, bai: 0, dapAn: dap(i), nguon: 'KT19' })); };
  them(o.tn || 45, 1, (i) => 'ABCD'[(i * 3 + 1) % 4]); them(o.ds || 0, 2, () => 'a) Đúng b) Sai c) Đúng d) Sai'); them(o.tl || 0, 3, (i) => String(i + 2));
  const kho = K.install(g, { rows, missingImages: 0 });
  let r; do { r = ok(w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  w.by = Object.fromEntries(kho.rows.map((x) => [x[0], x]));
  w.phan = (m) => { const d = String(w.by[m][cot('Dạng câu hỏi')]); return /III/.test(d) ? 'TL' : /II /.test(d) ? 'DS' : 'TN'; };
  w.dung = (m) => { const d = String(w.by[m][cot('Đáp án')]).trim(); return w.phan(m) === 'DS' ? ['D', 'S', 'D', 'S'] : d; };
  w.sai = (m) => (w.phan(m) === 'DS' ? ['S', 'D', 'S', 'D'] : w.phan(m) === 'TL' ? '-777' : w.dung(m) === 'A' ? 'B' : 'A');
  w.vao = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.em = (h, a, b) => {
    w.xoa(); let x = h.tok ? g.call(a, Object.assign({ token: h.tok }, b)) : { error: 'AUTH' };
    if (!x.ok && /^AUTH/.test(x.error)) { w.vao(h); x = g.call(a, Object.assign({ token: h.tok }, b)); }
    return x;
  };
  w.hs = (ten, lop) => ({ id: ok(w.gv('adminSaveStudent', { student: { hoTen: ten, lop: lop || '12A1', ngaySinh: '03/04/2008' } })).id, ten, lop: lop || '12A1' });
  w.ds = [{ id: 'HS0001', ten: 'Học Sinh Mẫu', lop: '12A1' }];
  for (let i = 2; i <= (o.em || 1); i++) w.ds.push(w.hs('Kiểm Thử ' + p2(i)));
  w.ds2 = []; for (let i = 1; i <= (o.em2 || 0); i++) w.ds2.push(w.hs('Lớp Bên ' + p2(i), '12A2'));
  w.sua = (h, x) => { const c = g.readTable_('HocSinh').find((s) => s.id === h.id); return ok(w.gv('adminSaveStudent', { student: Object.assign({ id: h.id, hoTen: c.hoTen, lop: c.lop, ngaySinh: '03/04/2008', trangThai: c.trangThai }, x) })); };
  w.mo = (h, body, lenh) => { const s = ok(w.em(h, lenh || 'practiceStart', body || { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 })); return { s, q: giai(s.attemptToken).qids }; };
  w.nopTho = (h, x, fn) => { const a = {}; x.q.forEach((m, i) => { const v = (fn || w.dung)(m, i); if (v != null) a[i + 1] = v; }); x.than = { attemptToken: x.s.attemptToken, answers: a }; return w.em(h, 'submitExam', x.than); };
  /** Làm một bài luyện 6 câu, ở lại `phut` phút. */
  w.lam = (h, fn, phut) => { const x = w.mo(h); w.tua((phut == null ? 5 : phut) * PHUT); return Object.assign(ok(w.nopTho(h, x, fn)), { than: x.than }); };
  w.me = (h) => ok(w.em(h, 'xpMe'));
  w.tc = (h) => ok(w.em(h, 'thuThach'));
  w.bang = (n) => { const d = g._sheets[n]._data(); return d.slice(1).filter((r) => r.some((v) => v !== '' && v != null)).map((r) => Object.fromEntries(d[0].map((c, i) => [c, r[i] == null ? '' : r[i]]))); };
  w.dong = (h) => w.bang('ThanhTich').find((x) => x['Mã HS'] === h.id) || {};
  w.js = (h) => JSON.parse(w.dong(h)[TT] || '{}');
  w.nk = (h, ma) => w.bang('NhatKyXP').filter((x) => x['Mã HS'] === h.id && (!ma || x['Loại'] === ma));
  w.khop = (h) => eq(+w.dong(h)['Tổng XP'] || 0, w.nk(h).reduce((a, x) => a + +x.XP, 0), 'tổng XP của ' + h.id + ' = tổng nhật ký');
  w.moTC = (x) => ok(w.gv('adminThuThachLuu', { tc: Object.assign({ lop: '12A1', loai: 'BAI', muc: 10, den: vn(w.ngay(20)), loiHua: '' }, x) })).id;
  w.ct = (id) => ok(w.gv('adminThuThach', { id }));
  /** Ghi thẳng phần góp / lịch học (dựng tình huống nhanh, phần đếm thật kiểm ở ca khác). */
  w.ghi = (h, fn) => { g.withLock_(() => { const row = g.xpRowOf_(h.id, true), s = g.xpState_(row, w.now()); fn(s); g.xpSave_(h.id, row, s, w.now()); }); w.xoa(); };
  w.gop = (h, id, n) => w.ghi(h, (s) => { s.tt.gop[id] = [n]; s.ttDoi = true; });
  w.lich = (h, ds) => w.ghi(h, (s) => { s.ch.lich = Object.fromEntries(ds.map((d) => [d, 'h'])); s.ch.ngayHoc = ds.slice().sort().pop(); s.ch.so = 1; });
  return w;
}
const cong = (r, ma) => ((r.xp && r.xp.cong) || []).filter((c) => c.ma === ma).reduce((a, c) => a + c.xp, 0);
const ngays = (th, a, b) => Array.from({ length: b - a + 1 }, (_, i) => th + '-' + p2(a + i));
/** Chạy `xen()` trọn vẹn ngay lúc lệnh khác đang chờ khóa (hai máy chạy cùng lúc): mỗi lần chạy Apps Script có bộ nhớ riêng. */
function luocKhoa(w, dieuKien, xen, viec) {
  const LS = w.g.LockService, cu = LS.getScriptLock; let n = 0;
  LS.getScriptLock = () => { const l = cu(); return { releaseLock: () => l.releaseLock(), tryLock: (ms) => (l.tryLock ? l.tryLock(ms) : true), hasLock: () => true, waitLock: (ms) => {
    if (!n && dieuKien.test(new Error().stack)) { n = 1; w.g.__giu = vm.runInContext('MEMO_', w.g); vm.runInContext('MEMO_ = {}', w.g); xen(); vm.runInContext('MEMO_ = __giu', w.g); }
    return l.waitLock(ms); } }; };
  try { return viec(); } finally { LS.getScriptLock = cu; eq(n, 1, 'phải tới bước chờ khóa'); }
}

console.log('Pha 19 — kiểm thử độc lập (máy chủ):');

/* ---------- A. Thử thách tháng ---------- */
t('K19-A1 (TC-19.1) 21 ngày học rải rác, không liền nhau, học thật từng ngày: +20 ở ngày 7, +30 ở 14, +50 và tem ở 21; mở web thêm không cộng nữa', () => {
  const w = the({ luc: '2027-01-01' }), h = w.ds[0], nhan = {};
  const hoc = [1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 19, 20, 22, 23, 25, 26, 28, 29, 31];
  eq(hoc.length, 21);
  for (let d = 1; d <= 31; d++) {
    w.toi('2027-01-' + p2(d)); w.me(h); // mở web mỗi ngày: không phải ngày học
    if (!hoc.includes(d)) { eq(w.me(h).tt.thang.ngay, hoc.filter((x) => x < d).length, 'ngày ' + d + ' chỉ mở web'); continue; }
    const n = hoc.indexOf(d) + 1, r = w.lam(h), x = cong(r, 'THANG_MOC');
    if (x) nhan[n] = x;
    w.me(h); w.tc(h); eq(cong(w.lam(h), 'THANG_MOC'), 0, 'bài thứ hai cùng ngày'); eq(w.me(h).tt.thang.ngay, n);
  }
  same(nhan, { 7: 20, 14: 30, 21: 50 });
  same(w.nk(h, 'THANG_MOC').map((x) => +x.XP), [20, 30, 50]); same(w.js(h).tem, ['2027-01']); same(w.tc(h).tem, ['2027-01']); w.khop(h);
});
t('K19-A2 giao thừa: nộp 23:59 ngày 31/12 vào tháng 12 (đủ 21, có tem 12); mở bài 23:50, nộp 00:01 ngày 01/01 là ngày học đầu của tháng 1', () => {
  const w = the({ luc: '2026-12-30' }), h = w.ds[0];
  w.lich(h, ngays('2026-12', 1, 20)); w.ghi(h, (s) => { s.tt.th['2026-12'] = 2; s.ttDoi = true; });
  w.toi('2026-12-31', 23, 54); const r = w.lam(h); // nộp lúc 23:59
  eq(cong(r, 'THANG_MOC'), 50); eq(r.xp.tt.thang.th, '2026-12'); eq(r.xp.tt.thang.ngay, 21); same(w.js(h).tem, ['2026-12']);
  const x = w.mo(h); w.toi('2027-01-01', 0, 1);
  const m0 = w.me(h).tt.thang; same([m0.th, m0.ngay, m0.muc, m0.con], ['2027-01', 0, 21, 31]);
  w.tua(4 * PHUT); const s = ok(w.nopTho(h, x)).xp; same([s.tt.thang.th, s.tt.thang.ngay, s.tt.thang.ke], ['2027-01', 1, 7]); eq(s.cong.filter((c) => c.ma === 'THANG_MOC').length, 0);
  const d = w.tc(h); eq(d.lich.length, 31); same(d.lich.filter((o) => o.loai === 'h').map((o) => o.ngay), ['2027-01-01']); same(d.tem, ['2026-12']); w.khop(h);
});
t('K19-A3 (TC-19.2) mục tiêu: 28 / 29 / 30 / 31 ngày là 21; tháng 2 nghỉ 4 ngày là 18 (6 / 12 / 18), nghỉ 10 ngày Tết là 14 (5 / 10 / 14); khoảng nghỉ vắt qua hai tháng chỉ tính phần trong tháng', () => {
  const w = the({ luc: '2027-02-01' }), h = w.ds[0];
  const muc = (d) => { w.toi(d); const x = w.me(h).tt.thang; return [x.muc, ...x.moc]; };
  same(muc('2027-02-01'), [21, 7, 14, 21]); same(muc('2027-04-01'), [21, 7, 14, 21]); same(muc('2028-02-01'), [21, 7, 14, 21]);
  w.set({ CHUOI_NGAY_NGHI: '30/01/2027-04/02/2027' }); same(muc('2027-02-01'), [18, 6, 12, 18]); same(muc('2027-01-05'), [21, 7, 14, 21]);
  w.set({ CHUOI_NGAY_NGHI: '03/02/2027-12/02/2027' }); same(muc('2027-02-01'), [14, 5, 10, 14]);
  w.lich(h, ngays('2027-02', 13, 25)); w.toi('2027-02-28', 23, 50); // 13 ngày, ngày thứ 14 là 28/02 lúc 23:55
  const r = w.lam(h); eq(r.xp.tt.thang.ngay, 14); eq(cong(r, 'THANG_MOC'), 100, 'web mới bật giữa tháng: nhận đủ ba mốc một lần'); eq(r.xp.tt.thang.tem, 1);
  w.toi('2027-03-01', 0, 1); const m = w.me(h).tt.thang; same([m.ngay, m.muc], [0, 21]);
});
t('K19-A4 mở web, bài bỏ trống, bài nộp vội: không thành ngày học; học trong ngày nghỉ chung vẫn tính là một ngày học', () => {
  const w = the({ set: { CHUOI_NGAY_NGHI: '06/01/2027' } }), h = w.ds[0];
  w.me(h); w.tc(h); w.lam(h, () => null); w.lam(h, null, 0); eq(w.me(h).tt.thang.ngay, 0);
  w.lam(h); eq(w.me(h).tt.thang.ngay, 1);
  w.toi('2027-01-06'); w.lam(h); eq(w.me(h).tt.thang.ngay, 2);
});
t('K19-A5 thẻ giữ lửa bù ngày lỡ (dùng thật): ngày dùng thẻ không thành ngày học của tháng', () => {
  const w = the(), h = w.ds[0]; w.lam(h); w.ghi(h, (s) => { s.ch.the = 2; });
  w.toi('2027-01-08'); w.lam(h); // lỡ 05–07/01: hai ngày đầu chuỗi đứng yên, ngày thứ ba dùng thẻ
  const l = w.tc(h).lich, the1 = l.filter((x) => x.loai === 't').length; assert.ok(the1 >= 1, 'phải có ngày dùng thẻ'); eq(l.filter((x) => x.loai === 'h').length, 2); eq(w.me(h).tt.thang.ngay, 2);
});
t('K19-A6 thầy thêm rồi bỏ ngày nghỉ giữa tháng: mốc đã nhận không nhận lại, không mất; tem đã có không thu; đúng 3 dòng nhật ký', () => {
  const w = the({ luc: '2027-03-01' }), h = w.ds[0]; w.lich(h, ngays('2027-03', 1, 13)); w.toi('2027-03-14'); eq(cong(w.lam(h), 'THANG_MOC'), 50);
  w.set({ CHUOI_NGAY_NGHI: '18/03/2027-29/03/2027' }); // còn 19 ngày → mục tiêu 15 (5 / 10 / 15)
  same(w.me(h).tt.thang.moc, [5, 10, 15]); w.toi('2027-03-15'); const r = w.lam(h); eq(cong(r, 'THANG_MOC'), 50); eq(r.xp.tt.thang.tem, 1);
  w.set({ CHUOI_NGAY_NGHI: '' }); w.toi('2027-03-16'); eq(cong(w.lam(h), 'THANG_MOC'), 0); const m = w.me(h).tt.thang; same([m.muc, m.nhan, m.tem, m.ke], [21, 3, 1, 0]);
  for (let d = 17; d <= 22; d++) { w.toi('2027-03-' + d); eq(cong(w.lam(h), 'THANG_MOC'), 0); }
  eq(w.nk(h, 'THANG_MOC').length, 3); w.khop(h);
});
t('K19-A7 huy hiệu: tem thứ nhất mở "Tem đầu tiên", ba tem ở ba tháng không liền mở "Ba tháng bền bỉ"; tem giữ hết, mốc tháng chỉ giữ 3 tháng; huy hiệu không cộng XP', () => {
  const w = the({ luc: '2026-12-10' }), h = w.ds[0], moi = {}; w.lam(h); // bài đầu tiên của em: máy tính lại huy hiệu từ bài cũ, chưa có tem
  ['2027-01', '2027-03', '2027-04', '2027-06'].forEach((th) => {
    w.toi(th + '-21'); w.lich(h, ngays(th, 1, 20)); const r = w.lam(h); moi[th] = ((r.xp.huyHieu || {}).moi || []).map((x) => x.id).filter((x) => /^tt/.test(x)); eq(cong(r, 'THANG_MOC'), 100);
  });
  same(moi, { '2027-01': ['tt1'], '2027-03': [], '2027-04': ['tt3'], '2027-06': [] });
  const s = w.js(h); same(Object.keys(s.th).sort(), ['2027-03', '2027-04', '2027-06']); same(s.tem.slice().sort(), ['2027-01', '2027-03', '2027-04', '2027-06']); w.khop(h);
});
t('K19-A8 XP mốc tháng nằm ngoài trần ngày, không làm hụt XP làm bài cùng ngày', () => {
  const w = the({ set: { XP_TOI_DA_NGAY: '50' } }), h = w.ds[0]; w.lich(h, ngays('2027-01', 1, 6)); w.toi('2027-01-08');
  const bai = [1, 2, 3, 4, 5].map(() => w.lam(h)); eq(cong(bai[0], 'THANG_MOC'), 20); same(bai.map((b) => cong(b, 'LUYEN')), [10, 10, 10, 10, 10]); eq(w.me(h).homNay, 70); w.khop(h);
});
t('K19-A9 đề thi thầy giao cũng tính ngày học tháng và bài nghiêm túc; lượt 3 cùng đề (hết lượt XP) là ngày học nhưng không là "bài nghiêm túc"', () => {
  const w = the({ em: 2 }), h = w.ds[0], id = w.moTC({ muc: 20 });
  const e = ok(w.gv('adminSaveExam', { exam: { tieuDe: 'Đề giao', trangThai: 'MO', thoiGian: 15, hienLoiGiai: 'NGAY', loaiDe: 'KIEM_TRA', soLanLam: 5 }, questions: ok(w.gv('adminBankToQuestions', { maKho: Object.keys(w.by).slice(0, 6) })).questions }));
  const de = e.id || e.examId || e.exam.id, ds = w.g.readTable_('CauHoi').filter((q) => String(q.examId) === String(de));
  const lam = () => { const s = ok(w.em(h, 'startExam', { examId: de })), a = {}; ds.forEach((q) => { a[q.stt] = q.dapAn; }); w.tua(10 * PHUT); return ok(w.em(h, 'submitExam', { attemptToken: s.attemptToken, answers: a })); };
  lam(); lam(); eq(w.me(h).tt.lop.cuaEm, 2); eq(w.me(h).tt.thang.ngay, 1);
  w.toi('2027-01-05'); lam(); eq(w.me(h).tt.lop.cuaEm, 2); eq(w.me(h).tt.thang.ngay, 2); same(w.js(h).gop[id], [2]);
});

/* ---------- B. Thử thách lớp: đếm, trần, đạt ---------- */
t('K19-B1 (TC-19.3, 19.4) lớp 40 em, mô phỏng cả tháng bằng bài làm thật: tổng, số bạn, ngày đạt, người được thưởng khớp mô hình tính tay; XP = nhật ký ở từng em', () => {
  const w = the({ em: 40, em2: 2 }), id = w.moTC({ muc: 120, den: '03/02/2027' }); // trần 12, tối thiểu 2
  const v0 = w.me(w.ds[0]).tt.lop; same([v0.toiDa, v0.toiThieu, v0.siSo], [12, 2, 40]);
  let hat = 7; const r = () => (hat = (hat * 1103515245 + 12345) % 2147483648) / 2147483648;
  const gop = {}, tran = (n) => Math.min(n, 12), tong = () => Object.values(gop).reduce((a, n) => a + tran(n), 0); let ngayDat = '', lanDat = 0;
  for (let d = 0; d < 31; d++) {
    w.toi(new Date(Date.UTC(2027, 0, 4 + d)).toISOString().slice(0, 10), 8);
    w.ds.forEach((h, i) => {
      const lan = i === 0 ? 2 : i > 36 ? 0 : r() < (i < 12 ? 0.3 : i < 30 ? 0.12 : 0.03) ? 1 : 0; // em 1 chăm nhất, 3 em không góp
      for (let k = 0; k < lan; k++) {
        const boBai = r() < 0.15, x = w.lam(h, boBai ? w.sai : null);
        if (!boBai) gop[h.id] = (gop[h.id] || 0) + 1;
        const datMoi = !ngayDat && tong() >= 120; if (datMoi) ngayDat = w.ngay();
        eq((x.xp.tt && x.xp.tt.lop && x.xp.tt.lop.datMoi) || 0, datMoi ? 1 : 0); lanDat += datMoi ? 1 : 0;
        if (!boBai) eq(x.xp.tt.lop.tong, tong());
      }
    });
    if (d % 6 === 0) w.lam(w.ds2[0]);
  }
  eq(lanDat, 1); assert.ok(ngayDat > '2027-01-08' && ngayDat < '2027-02-03', 'mô phỏng phải đạt giữa chừng: ' + ngayDat);
  w.ds.slice(0, 40).forEach((h) => { w.me(h); w.me(h); });
  const c = w.ct(id); eq(c.tc.tong, tong()); eq(c.tc.soBan, Object.keys(gop).length); eq(c.tc.dat, ngayDat); eq(c.tuan.reduce((a, n) => a + n, 0), tong(), 'cộng các tuần = tổng'); eq(c.tuan.length, 5);
  c.hocSinh.forEach((x) => { eq(x.gop, gop[x.id] || 0); eq(x.tinh, tran(gop[x.id] || 0)); });
  assert.ok(gop.HS0001 > 40); w.ds.forEach((h) => { eq(w.nk(h, 'THU_THACH').length, (gop[h.id] || 0) >= 2 ? 1 : 0, h.id); w.khop(h); });
  eq(w.js(w.ds2[0]).gop && Object.keys(w.js(w.ds2[0]).gop).length || 0, 0, 'lớp khác không có phần góp');
});
t('K19-B2 trần và phần tối thiểu theo công thức ⌈4 × mốc / sĩ số⌉, ⌈mốc / sĩ số / 2⌉; em vượt trần vẫn thấy đủ số của mình', () => {
  const w = the({ em: 31 }), [a, b] = w.ds;
  let id = w.moTC({ muc: 200 }); const v = () => w.me(a).tt.lop; same([v().toiDa, v().toiThieu], [26, 4]);
  w.gop(a, id, 26); eq(v().tong, 26); w.gop(a, id, 27); same([v().tong, v().cuaEm], [26, 27]); w.gop(b, id, 60); same([v().tong, v().soBan], [52, 2]);
  [[10, 2, 1], [31, 4, 1], [62, 8, 1], [63, 9, 2], [5000, 646, 81]].forEach(([muc, max, min]) => { ok(w.gv('adminThuThachKet', { id })); id = w.moTC({ muc }); same([v().toiDa, v().toiThieu], [max, min], 'mốc ' + muc); });
});
t('K19-B3 chỉ đếm từ lúc mở; bài sơ sài, bài đúng dưới 1/3 không góp; loại NGÀY mỗi ngày một lần kể cả lúc 23:59 và 00:01', () => {
  const w = the({ em: 3, em2: 3 }), [a] = w.ds, [b] = w.ds2; w.lam(a);
  w.moTC({ muc: 20 }); eq(w.me(a).tt.lop.cuaEm, 0); w.lam(a, w.sai); w.lam(a, () => null); w.lam(a, null, 0); eq(w.me(a).tt.lop.cuaEm, 0); w.lam(a); eq(w.me(a).tt.lop.cuaEm, 1);
  w.moTC({ lop: '12A2', loai: 'NGAY', muc: 20 }); w.toi('2027-01-05', 23, 54); w.lam(b); w.lam(b); eq(w.ngay(), '2027-01-06');
  eq(w.me(b).tt.lop.cuaEm, 2, 'nộp 23:59 và 00:04 là hai ngày học'); w.lam(b); eq(w.me(b).tt.lop.cuaEm, 2);
});
t('K19-B4 (TC-19.4) hai em nộp cùng lúc (em B chen vào lúc em A chờ khóa), không xóa đệm: đủ số cả hai, chỉ một lần "vừa đạt", mỗi em thưởng một lần', () => {
  const w = the({ em: 4 }), [a, b, c] = w.ds, id = w.moTC({ muc: 10 }); w.gop(c, id, 8); w.gop(a, id, 1); w.gop(b, id, 1);
  // tổng đã 10 thì lần mở web kế tiếp chốt; ở đây hạ c xuống 7 để hai bài nộp cùng lúc: 7 + 1 + 1 = 9, rồi 10, rồi 11
  w.gop(c, id, 7); w.vao(a); w.vao(b); const xa = w.mo(a), xb = w.mo(b); w.tua(5 * PHUT); w.giuDem = true; let rb;
  const ra = luocKhoa(w, /xpAward_/, () => { rb = ok(w.nopTho(b, xb)); }, () => ok(w.nopTho(a, xa)));
  eq(rb.xp.tt.lop.tong, 10); eq(rb.xp.tt.lop.datMoi, 1); eq(ra.xp.tt.lop.tong, 11); eq(ra.xp.tt.lop.datMoi, 0); eq(cong(ra, 'THU_THACH'), 50); eq(cong(rb, 'THU_THACH'), 50);
  w.me(a); w.me(b); same([w.js(a).gop[id], w.js(b).gop[id]], [[2], [2]]); eq(w.nk(a, 'THU_THACH').length, 1); eq(w.nk(b, 'THU_THACH').length, 1); eq(w.bang('ThuThach')[0]['Trạng thái'], 'DAT'); w.khop(a); w.khop(b);
});
t('K19-B5 đệm 60 giây: em khác nộp bài qua máy chủ rồi thì em mở trang ngay sau đó (không xóa đệm) thấy tổng mới; thầy sửa mốc thì thấy mốc mới', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, id = w.moTC({ muc: 20 }); w.vao(a); w.vao(b); w.giuDem = true;
  eq(w.me(b).tt.lop.tong, 0); w.lam(a); eq(w.me(b).tt.lop.tong, 1); w.lam(b); eq(w.me(a).tt.lop.tong, 2);
  ok(w.gv('adminThuThachLuu', { tc: { id, lop: '12A1', loai: 'BAI', muc: 30, den: vn(w.ngay(10)), loiHua: 'x' } })); same([w.me(a).tt.lop.muc, w.me(a).tt.lop.loiHua], [30, 'x']);
  ok(w.gv('adminThuThachKet', { id })); eq(w.me(a).tt.lop, null);
});
t('K19-B6 (TC-19.5) thưởng một lần dù gọi dồn: nộp lại cùng lượt 3 lần, xpMe, bootstrap, thuThach, mở hai máy cùng lúc; tổng XP = nhật ký', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, id = w.moTC({ muc: 10 }); w.gop(b, id, 9); const r = w.lam(a);
  eq(cong(r, 'THU_THACH'), 0, 'phần tối thiểu 2, em mới 1'); const xp0 = w.me(a).xp; for (let i = 0; i < 3; i++) w.em(a, 'submitExam', r.than); eq(w.me(a).tt.lop.cuaEm, 1); eq(w.me(a).xp, xp0);
  w.lam(a); [1, 2].forEach(() => ['xpMe', 'bootstrap', 'thuThach'].forEach((l) => w.em(a, l))); eq(w.nk(a, 'THU_THACH').length, 1); w.khop(a);
  luocKhoa(w, /tcTrangChu_/, () => { w.me(b); }, () => w.me(b)); w.tc(b); w.lam(b); eq(w.nk(b, 'THU_THACH').length, 1); w.khop(b); same(w.js(b).nhan, [id]);
});
t('K19-B7 đạt lúc 23:59 ngày cuối: tính; ngày hôm sau nộp thì không còn đếm. Chưa đạt thì hết hạn: không thưởng, không trừ, còn thấy phần đã góp', () => {
  const w = the({ em: 3 }), [a, b] = w.ds; w.moTC({ muc: 10, den: '10/01/2027' }); const id = w.bang('ThuThach')[0]['Mã']; w.gop(b, id, 9);
  w.toi('2027-01-10', 23, 54); const r = w.lam(a); eq(r.xp.tt.lop.datMoi, 1); eq(r.xp.tt.lop.dat, '2027-01-10');
  w.toi('2027-01-11', 0, 1); eq(w.lam(a).xp.tt.lop, undefined); eq(w.js(a).gop[id][0], 1); eq(w.me(b).tt.moiNhan.xp, 50);
  const v = the({ em: 3 }), i2 = v.moTC({ muc: 10, den: '10/01/2027' }); v.gop(v.ds[1], i2, 8); v.lam(v.ds[0]); v.toi('2027-01-10', 23, 57); const x = v.mo(v.ds[0]); v.tua(4 * PHUT); const xp = v.me(v.ds[1]).xp;
  eq(ok(v.nopTho(v.ds[0], x)).xp.tt.lop, undefined, 'mở bài trước nửa đêm, nộp sau hạn'); const c = v.tc(v.ds[0]); eq(c.lop, null); same([c.truoc.tt, c.truoc.tong, c.truoc.muc, c.truoc.cuaEm], ['HET', 9, 10, 1]); eq(v.me(v.ds[1]).xp, xp);
  assert.ok(ok(v.gv('adminThuThachLuu', { tc: { lop: '12A1', loai: 'BAI', muc: 10, den: '31/01/2027' } })).id, 'hết hạn rồi thì mở được cái mới');
});
t('K19-B8 hạn nhận 14 ngày: đạt 20/01 lúc 23:50, em nhận 03/02 lúc 23:59 được, em khác 04/02 lúc 00:01 thì hết', () => {
  const w = the({ em: 4, luc: '2027-01-20' }), [a, b, c] = w.ds, id = w.moTC({ muc: 10, den: '26/01/2027' }); w.gop(a, id, 3); w.gop(b, id, 3); w.gop(c, id, 3); w.toi('2027-01-20', 23, 45); eq(w.lam(a).xp.tt.lop.dat, '2027-01-20');
  w.toi('2027-02-03', 23, 59); eq(w.me(b).tt.moiNhan.xp, 50); w.toi('2027-02-04', 0, 1); eq(w.me(c).tt.moiNhan, undefined); w.lam(c); eq(w.nk(c, 'THU_THACH').length, 0);
});
t('K19-B9 đạt rồi vẫn đếm tới ngày kết thúc: em góp thiếu làm thêm thì nhận; em chưa góp gì cũng nhận được khi góp đủ; ai đã nhận không nhận nữa', () => {
  const w = the({ em: 4 }), [a, b, c] = w.ds, id = w.moTC({ muc: 16, den: '20/01/2027' }); w.gop(b, id, 15); w.lam(a); eq(w.me(a).tt.lop.tt, 'DAT'); // tối thiểu 2
  w.toi('2027-01-12'); eq(cong(w.lam(a), 'THU_THACH'), 50); eq(cong(w.lam(c), 'THU_THACH'), 0); w.toi('2027-01-18'); eq(cong(w.lam(c), 'THU_THACH'), 50); eq(cong(w.lam(c), 'THU_THACH'), 0);
  assert.ok(w.me(c).tt.lop.tong >= 19); [a, b, c].forEach((h) => { w.me(h); eq(w.nk(h, 'THU_THACH').length, 1); w.khop(h); });
});
t('K19-B10 em bị khóa: rời tổng, sĩ số, số bạn; mở khóa thì về lại đủ; bị khóa lúc lớp đạt, mở khóa trong 14 ngày thì vẫn nhận', () => {
  const w = the({ em: 4 }), [a, b, c] = w.ds, id = w.moTC({ muc: 12 }); w.gop(a, id, 4); w.gop(b, id, 5);
  w.sua(b, { trangThai: 'KHOA' }); let v = w.me(a).tt.lop; same([v.tong, v.soBan, v.siSo, v.toiDa], [4, 1, 3, 12]); err(w.g.call('loginPin', { studentId: b.id, pin: w.g.pinOf_(w.g.findStudent_(b.id)) }));
  w.sua(b, { trangThai: '' }); v = w.me(a).tt.lop; same([v.tong, v.soBan, v.siSo], [9, 2, 4]);
  w.sua(b, { trangThai: 'KHOA' }); w.gop(c, id, 7); w.gop(a, id, 5); w.me(a); eq(w.bang('ThuThach')[0]['Trạng thái'], 'DAT'); w.toi('2027-01-15'); w.sua(b, { trangThai: '' }); eq(w.me(b).tt.moiNhan.xp, 50); w.khop(b);
});
t('K19-B11 em chuyển lớp: phần góp cũ không sang lớp mới, góp mới vào lớp mới; đã góp đủ thì nhận khi lớp cũ đạt; quay lại lớp cũ thì phần cũ còn', () => {
  const w = the({ em: 3, em2: 2 }), [a, b, c] = w.ds, i1 = w.moTC({ muc: 12 }), i2 = w.moTC({ lop: '12A2', muc: 10 }); w.gop(b, i1, 3); w.gop(a, i1, 2);
  w.sua(b, { lop: '12A2' }); eq(w.me(a).tt.lop.tong, 2); let v = w.me(b).tt.lop; same([v.id, v.cuaEm, v.tong], [i2, 0, 0]); w.lam(b); same([w.js(b).gop[i1], w.js(b).gop[i2]], [[3], [1]]); eq(w.me(a).tt.lop.tong, 2);
  w.gop(c, i1, 9); w.lam(a); eq(w.bang('ThuThach')[0]['Trạng thái'], 'DAT'); const x = w.me(b); eq(x.tt.moiNhan.id, i1); w.khop(b);
  w.sua(b, { lop: '12A1' }); v = w.me(b).tt.lop; same([v.id, v.cuaEm, v.daNhan], [i1, 3, 1]); w.me(b); eq(w.nk(b, 'THU_THACH').length, 1);
});
t('K19-B12 mở thử thách mới khi cái cũ đã đạt mà chưa hết hạn: trang chủ hiện cái mới; em góp thiếu ở cái cũ vẫn kịp nhận; hai cái không lẫn số', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, cu = w.moTC({ muc: 12, den: '30/01/2027' }); w.gop(b, cu, 11); w.lam(a); eq(w.me(b).tt.moiNhan.id, cu);
  w.toi('2027-01-06'); const moi = w.moTC({ muc: 60, den: '30/01/2027', loiHua: 'Mới' }); let v = w.me(a).tt.lop; same([v.id, v.tong, v.cuaEm], [moi, 0, 0]);
  const r = w.lam(a); eq(cong(r, 'THU_THACH'), 50, 'cái cũ đủ phần tối thiểu 2'); w.lam(a); const s = w.js(a); eq(s.gop[cu][0], 3); eq(s.gop[moi][0], 2); same(s.nhan, [cu]); v = w.me(a).tt.lop; same([v.id, v.tong], [moi, 2]); eq(w.tc(a).truoc.id, cu); w.khop(a);
});

tLoi('KT-7', 'K19-B13 em vắng mặt lúc hai thử thách liên tiếp cùng đạt, mở web một lần nhận cả hai: XP đủ 2 lần +50 và em được báo cả hai (kèm lời hứa của từng cái)', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, i1 = w.moTC({ muc: 10, den: '30/01/2027', loiHua: 'Hứa một' }); w.gop(b, i1, 9); w.lam(a); w.toi('2027-01-07'); const i2 = w.moTC({ muc: 10, den: '30/01/2027', loiHua: 'Hứa hai' }); w.gop(b, i2, 9); w.lam(a);
  const m = [w.me(b), w.me(b)], t0 = w.tc(b); eq(w.nk(b, 'THU_THACH').length, 2); w.khop(b); const bao = J([m.map((x) => [x.tt.moiNhan, x.tt.lop]), t0.lop]); assert.ok(bao.includes('Hứa một') && bao.includes('Hứa hai'), 'chỉ báo một cái: ' + J(m.map((x) => [x.tt.moiNhan, x.tt.lop.loiHua])));
});

/* ---------- C. Câu sửa trong Sổ tay, nước rút, nhóm ---------- */
const lamSai = (w, h, n) => w.lam(h, (m, i) => (i < n ? w.sai(m) : w.dung(m)));
const khac = (w, h, fn) => { const x = w.mo(h, { kieu: 'KHAC_PHUC', mau: 'MUOI_CAU' }); w.tua(20 * PHUT); return Object.assign(ok(w.nopTho(h, x, fn)), { than: x.than, q: x.q }); };
const mau = (w, h) => { const d = {}; ok(w.em(h, 'notebook')).items.forEach((x) => { d[x.key || x.ma || J(x)] = x.mau; }); return d; };
t('K19-C1 loại CÂU SỬA qua Sổ tay thật: số góp = số câu đổi màu lên trong Sổ tay (đỏ → vàng → xanh); làm sai lại không góp; bạn cùng lớp thấy tổng tăng', () => {
  const w = the({ em: 2 }), [a, b] = w.ds; lamSai(w, a, 4); w.toi('2027-01-05'); const id = w.moTC({ loai: 'SUA', muc: 20 }); let gop = 0;
  const bac = { do: 0, vang: 1, xanh: 2 };
  for (const d of ['2027-01-06', '2027-01-10', '2027-01-16', '2027-01-22']) {
    w.toi(d); const t0 = mau(w, a); let r; try { r = khac(w, a, d === '2027-01-06' ? (m, i) => (i === 0 ? w.sai(m) : w.dung(m)) : null); } catch (e) { break; }
    const t1 = mau(w, a), len = Object.keys(t0).filter((k) => bac[t1[k]] > bac[t0[k]]).length; gop += len; const v = r.xp.tt && r.xp.tt.lop;
    eq(v ? v.them : 0, len, d + ': góp = số câu lên màu ' + J([t0, t1])); eq(w.me(b).tt.lop.tong, gop); w.em(a, 'submitExam', r.than); eq(w.me(a).tt.lop.cuaEm, gop);
  }
  w.toi('2027-01-23'); lamSai(w, a, 6); eq(w.me(a).tt.lop.cuaEm, gop, 'bài mới sai thêm: không bớt, không thêm');
  assert.ok(gop >= 5, 'phải có câu lên hai bậc: ' + gop); eq(w.js(a).gop[id].reduce((x, y) => x + y, 0), gop); eq(w.ct(id).tuan.length, 3); w.khop(a);
});
t('K19-C2 nước rút: đề thi thử làm nghiêm túc góp đúng 1 bài và 1 ngày học, cùng ô kết quả thi thử; nộp vội không góp; trang chủ có cả hai phần', () => {
  const w = the({ em: 2, em2: 2, tn: 60, ds: 12, tl: 18 }), [a] = w.ds, [b] = w.ds2; ok(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'Kỳ thử', ngay: vn(w.ngay(25)), lop: '12', soNgay: '' } }));
  w.moTC({ muc: 20 }); w.moTC({ lop: '12A2', loai: 'NGAY', muc: 20 }); const m = w.me(a); assert.ok(m.nr && m.tt.lop && m.tt.thang);
  const thi = (h, fn, phut) => { const x = w.mo(h, {}, 'thiThuStart'); w.tua(phut * PHUT); return ok(w.nopTho(h, x, fn)); };
  eq(thi(a, (q, i) => (i < 5 ? w.dung(q) : null), 1).xp.tt, undefined); eq(w.me(a).tt.lop.cuaEm, 0);
  const r = thi(a, null, 40); assert.ok(r.thiThu.lanDau); same([r.xp.tt.lop.them, r.xp.tt.lop.tong, r.xp.tt.thang.ngay], [1, 1, 1]); eq(thi(b, null, 40).xp.tt.lop.them, 1); w.khop(a); w.khop(b);
});
t('K19-C3 cùng một bài: mục tiêu tuần của nhóm, mốc tháng và lớp đạt mốc → ba khoản riêng, không cái nào mất, tổng XP khớp; bộ đếm nhóm và lớp bằng nhau', () => {
  const w = the({ em: 4, set: { CHO_NHOM: 'CO', CHO_NHIEM_VU: 'CO' }, luc: '2027-01-11' }), [a, b, c] = w.ds; ok(w.gv('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: [a.id, b.id] }));
  w.lich(a, ngays('2027-01', 4, 9)); const id = w.moTC({ muc: 12 }); w.gop(c, id, 9); w.lam(a); w.lam(a); eq(w.me(a).tt.lop.tong, 11);
  const tn = JSON.parse(w.dong(a)['Tuần nhóm (JSON)'] || '{}'); if (tn.bai != null) eq(tn.bai, 2, 'nhóm và lớp đếm cùng nguồn');
  eq(w.nk(a, 'THANG_MOC').length, 1); const r = w.lam(a); eq(r.xp.tt.lop.datMoi, 1); eq(cong(r, 'THU_THACH'), 50); [a, b, c].forEach((h) => { w.me(h); w.khop(h); }); eq(r.xp.sau - r.xp.truoc, r.xp.cong.reduce((x, y) => x + y.xp, 0));
});
t('K19-C4 đếm theo giới hạn mỗi ngày đã có: bài luyện thứ 6 trong ngày (hết lượt XP) không góp; hôm sau góp tiếp', () => {
  const w = the({ em: 2 }), [a] = w.ds; w.moTC({ muc: 30 }); for (let i = 0; i < 7; i++) w.lam(a); eq(w.me(a).tt.lop.cuaEm, 5); w.toi('2027-01-05'); w.lam(a); eq(w.me(a).tt.lop.cuaEm, 6);
});

/* ---------- D. Giáo viên, quyền, riêng tư ---------- */
t('K19-D1 (TC-19.6) mở sai dữ liệu bị từ chối, không ghi dòng; biên đúng: 7 và 31 ngày, mốc 10 và 5000, lời hứa 120 ký tự; ngày 29/02 năm thường bị từ chối', () => {
  const w = the({ em: 2, em2: 2, luc: '2027-02-01' }), th = (x) => w.gv('adminThuThachLuu', { tc: Object.assign({ lop: '12A1', loai: 'BAI', muc: 20, den: '20/02/2027', loiHua: '' }, x) });
  [{ muc: 9 }, { muc: 5001 }, { muc: -20 }, { muc: '' }, { muc: '1e3' }, { muc: 'nhiều' }, { den: '06/02/2027' }, { den: '04/03/2027' }, { den: '29/02/2027' }, { den: '31/01/2027' }, { den: '' }, { loai: '' }, { loai: 'DIEM' }, { lop: '' }, { lop: '12A9' }, { loiHua: 'ă'.repeat(121) }].forEach((x) => err(th(x)));
  err(w.gv('adminThuThachLuu', {})); eq(w.bang('ThuThach').length, 0);
  ok(th({ muc: 10, den: '07/02/2027', loiHua: 'ă'.repeat(120) })); ok(th({ lop: '12A2', muc: 5000, den: '03/03/2027' })); const v = w.me(w.ds[0]).tt.lop; eq(v.loiHua.length, 120); eq(v.con, 6);
  assert.match(err(th({})), /đang có/); eq(w.bang('ThuThach').length, 2);
  const mot = the({ em: 1 }); assert.match(err(mot.gv('adminThuThachLuu', { tc: { lop: '12A1', loai: 'BAI', muc: 10, den: '20/01/2027' } })), /2 em/);
});
t('K19-D2 thầy bấm mở hai lần cùng lúc cho một lớp: chỉ một thử thách được mở', () => {
  const w = the({ em: 2 }); w.gv('adminThuThach'); let r2; const tc = { lop: '12A1', loai: 'BAI', muc: 20, den: '20/01/2027' };
  const r1 = luocKhoa(w, /apiAdminThuThachLuu_/, () => { r2 = w.gv('adminThuThachLuu', { tc }); }, () => w.gv('adminThuThachLuu', { tc })); eq([r1, r2].filter((r) => r.ok).length, 1); eq(w.bang('ThuThach').length, 1);
});
t('K19-D3 sửa khi chưa đạt: mốc, ngày, lời hứa; loại chỉ đổi khi tổng 0; đã đạt / đã kết thúc thì không sửa được; kết thúc sớm: em không thấy, không thưởng, góp tiếp không đếm', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, id = w.moTC({ loai: 'SUA', muc: 30 }), sua = (x) => w.gv('adminThuThachLuu', { tc: Object.assign({ id, lop: '12A1', loai: 'BAI', muc: 30, den: '30/01/2027', loiHua: '' }, x) });
  ok(sua({})); eq(w.me(a).tt.lop.loai, 'BAI'); w.lam(a); assert.match(err(sua({ loai: 'NGAY' })), /đổi loại/); err(sua({ den: '10/02/2027' })); err(sua({ den: '09/01/2027' })); err(sua({ muc: 3 })); ok(sua({ den: '10/01/2027', muc: 40, loiHua: '=1+1 "hứa" <i>' }));
  const v = w.me(a).tt.lop; same([v.muc, v.den, v.loiHua, v.tong], [40, '2027-01-10', '=1+1 "hứa" <i>', 1]); w.gop(b, id, 39); ok(w.gv('adminThuThachKet', { id })); w.lam(a); same([w.me(a).tt.lop, w.tc(a).lop, w.tc(a).truoc], [null, null, null]); eq(w.nk(a, 'THU_THACH').length + w.nk(b, 'THU_THACH').length, 0);
  err(sua({})); err(w.gv('adminThuThachKet', { id })); err(w.gv('adminThuThachKet', { id: 'LẠ' })); err(w.gv('adminThuThach', { id: 'LẠ' })); assert.ok(w.moTC({}));
});
t('K19-D4 hạ mốc: trần và phần tối thiểu tính lại theo mốc mới, phần trăm không bao giờ giảm, tổng mới đủ mốc thì đạt ngay và thưởng đúng một lần (xem KT-2: con số tổng có thể tụt)', () => {
  const w = the({ em: 10 }), id = w.moTC({ muc: 100 }), sua = (muc) => ok(w.gv('adminThuThachLuu', { tc: { id, lop: '12A1', loai: 'BAI', muc, den: '24/01/2027' } })); // trần 40
  w.gop(w.ds[0], id, 40); w.gop(w.ds[1], id, 10); let pct = 0; const v = () => w.me(w.ds[0]).tt.lop;
  eq(v().tong, 50); eq(sua(50).dat, false); same([v().tong, v().toiDa, v().toiThieu], [30, 20, 3]);
  [100, 80, 60, 50, 40].forEach((m) => { sua(m); const x = v(); assert.ok(x.tong / x.muc >= pct - 1e-9, J([m, x.tong, pct])); pct = x.tong / x.muc; }); eq(v().tt, 'MO'); w.gop(w.ds[2], id, 5); w.gop(w.ds[3], id, 5); w.gop(w.ds[4], id, 3); eq(sua(35).dat, true);
  w.me(w.ds[0]); w.me(w.ds[0]); eq(w.nk(w.ds[0], 'THU_THACH').length, 1);
});
t('K19-D5 quyền: học sinh, người chưa đăng nhập, mã phiên sửa tay đều không gọi được lệnh của thầy, kể cả gửi kèm vai trò; không có gì bị đổi', () => {
  const w = the({ em: 3 }), id = w.moTC({ muc: 20 }), truoc = J(w.g._sheets.ThuThach._data()), [a] = w.ds; w.vao(a);
  ['adminThuThach', 'adminThuThachLuu', 'adminThuThachKet'].forEach((l) => { const x = { id, role: 'teacher', tc: { id, lop: '12A1', loai: 'BAI', muc: 10, den: '20/01/2027' } };
    err(w.em(a, l, x)); err(w.g.call(l, x)); err(w.g.call(l, Object.assign({ token: a.tok.slice(0, -3) + 'abc' }, x))); });
  err(w.g.call('thuThach', { studentId: a.id })); eq(J(w.g._sheets.ThuThach._data()), truoc);
  w.gop(w.ds[1], id, 3); const v = ok(w.em(a, 'thuThach', { studentId: w.ds[1].id })); eq(v.lop.cuaEm, 0, 'không xem được phần của bạn bằng mã của bạn');
});
t('K19-D6 học sinh không nhận tên, mã hay số riêng của bạn ở mọi lệnh có thử thách; thầy thì thấy đủ từng em', () => {
  const w = the({ em: 4 }), [a, b, c] = w.ds, id = w.moTC({ muc: 40 }); w.gop(b, id, 7); w.gop(c, id, 11); const s = J([w.me(a).tt, w.tc(a), w.lam(a).xp.tt, ok(w.em(a, 'bootstrap')).xp && ok(w.em(a, 'bootstrap')).xp.tt]);
  assert.ok(!/HS000[2-9]|Kiểm Thử|"gop"|"em":/.test(s), s); assert.ok(!/:7[,}]|:11[,}]/.test(s.replace(/"(ngay|muc|ke|con|nghi)":\d+|\[7,14,21\]/g, '')), 'không lộ số của từng bạn: ' + s);
  const h = w.ct(id).hocSinh; same(h.map((x) => x.gop), [11, 7, 1, 0]); assert.ok(h.every((x) => x.hoTen && x.id && x.ngay != null));
});

/* ---------- E. Tương thích, hỏng hóc ---------- */
t('K19-E1 (TC-19.7) Sheet dựng bằng Code.gs 1.19.5 có bài và XP: trước setup vẫn nộp được và không mất XP; setup hai lần không nhân đôi trang, cột, cài đặt, không đặt lại giá trị thầy đã sửa', () => {
  const cu = the({ code: codeCu(), em: 3 }), h = cu.ds[0]; eq(cu.me(h).tt, undefined); cu.lam(h); cu.lam(h); const xp = +cu.dong(h)['Tổng XP']; assert.ok(xp > 0);
  const w = the({ em: 1 }); Object.keys(cu.g._sheets).forEach((n) => { if (w.g._sheets[n]) w.g._sheets[n]._setData(cu.g._sheets[n]._data().map((r) => r.slice())); }); delete w.g._sheets.ThuThach; w.xoaHet(); w.by = cu.by;
  const mk = w.g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1], gv = (a, b) => { w.xoaHet(); return w.g.call(a, Object.assign({ token: ok(w.g.call('loginAdminPassword', { password: mk })).token }, b)); }, em = { id: h.id };
  assert.ok(!w.g._sheets.ThanhTich._data()[0].includes(TT)); let m = w.me(em); eq(m.xp, xp); eq(m.tt.lop, null); eq(m.tt.thang.ngay, 1); w.lam(em); assert.ok(w.me(em).xp > xp); w.khop(em); ok(gv('adminThuThach', {}));
  w.g.setup(); ok(gv('adminSaveSettings', { settings: { THU_THACH_NGAY: '15' } })); w.g.setup(); w.xoaHet();
  const cd = w.g._sheets.CaiDat._data().map((r) => r[0]); ['CHO_THU_THACH', 'THU_THACH_NGAY', 'THU_THACH_XP_LOP'].forEach((k) => eq(cd.filter((x) => x === k).length, 1, k)); eq(w.me(em).tt.thang.muc, 15);
  eq(w.g._sheets.ThuThach._data().length, 1); const td = w.g._sheets.ThanhTich._data()[0]; eq(td.filter((x) => x === TT).length, 1); eq(td[td.length - 2], TT); w.khop(em);
  ok(gv('adminThuThachLuu', { tc: { lop: '12A1', loai: 'BAI', muc: 10, den: '20/01/2027' } })); w.lam(em); eq(w.me(em).tt.lop.tong, 1); const soDong = w.bang('ThuThach').length; w.g.setup(); w.xoaHet(); eq(w.bang('ThuThach').length, soDong); eq(w.me(em).tt.lop.tong, 1);
});
t('K19-E2 (TC-19.7) lớp không có thử thách: nộp bài luyện đọc / ghi như bản 1.19.5, chỉ thêm một lần đọc trang ThuThach; mở trang chủ cũng vậy, không ghi', () => {
  const do1 = (code) => { const w = the({ code, em: 2 }), h = w.ds[0]; w.lam(h); w.me(h); const x = w.mo(h); w.tua(5 * PHUT); w.xoa(); w.g._resetStats(); ok(w.nopTho(h, x)); const nop = JSON.parse(J([w.g._stats.reads, w.g._stats.writes])); w.g._resetStats(); w.me(h); return [nop, JSON.parse(J([w.g._stats.reads, w.g._stats.writes]))]; };
  const cu = do1(codeCu()), moi = do1(); moi.forEach((x, i) => { eq(x[0].ThuThach, 1); delete x[0].ThuThach; assert.deepStrictEqual(x, cu[i]); });
});
t('K19-E3 ngày trong trang ThuThach bị Google Sheet đổi thành kiểu Ngày, số thành chữ: vẫn đếm, vẫn đạt', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, id = w.moTC({ muc: 10 }), d = w.g._sheets.ThuThach._data(), c = (n) => d[0].indexOf(n);
  const ngay = (s) => { const [x, y, z] = String(s).slice(0, 10).split('/').map(Number); return vm.runInContext(`new Date(${Date.UTC(z, y - 1, x) - 7 * GIO})`, w.g); };
  d[1][c('Từ ngày')] = ngay(d[1][c('Từ ngày')]); d[1][c('Đến ngày')] = ngay(d[1][c('Đến ngày')]); d[1][c('Mốc')] = String(d[1][c('Mốc')]); d[1][c('Sĩ số lúc mở')] = '3'; w.xoaHet();
  w.gop(b, id, 9); const r = w.lam(a); eq(r.xp.tt.lop.datMoi, 1); same([r.xp.tt.lop.tu, r.xp.tt.lop.den], ['2027-01-04', '2027-01-24']); eq(w.me(b).tt.moiNhan.xp, 50);
});
tLoi('KT-3', 'K19-E3b ô "Đạt lúc" thành kiểu Ngày giờ (thầy định dạng lại cột): lớp đã đạt, em góp đủ vẫn được thưởng', () => {
  const w = the({ em: 3 }), [a, b] = w.ds, id = w.moTC({ muc: 10 }), d = w.g._sheets.ThuThach._data(); w.gop(b, id, 9); w.lam(a);
  d[1][d[0].indexOf('Đạt lúc')] = vm.runInContext(`new Date(${w.now()})`, w.g); w.xoaHet(); const m = w.me(b).tt; assert.ok(m.moiNhan && m.moiNhan.xp === 50, 'lớp ' + m.lop.tt + ' ' + m.lop.tong + '/10, em góp 9 nhưng không được thưởng');
});
t('K19-E4 phần thử thách lỗi hoàn toàn (đọc trang ThuThach báo lỗi): bài vẫn nộp, XP và mốc tháng vẫn ghi, trang chủ vẫn mở', () => {
  const w = the({ em: 2 }), h = w.ds[0]; w.lich(h, ngays('2027-01', 1, 6)); w.toi('2027-01-08'); w.moTC({ muc: 20 }); const cu = w.g.tcDs_; w.g.tcDs_ = () => { throw new Error('Sheets bận'); };
  const r = w.lam(h); eq(r.diem, 10); assert.ok(cong(r, 'LUYEN') > 0); eq(cong(r, 'THANG_MOC'), 20); assert.ok(w.me(h).xp > 0); w.g.tcDs_ = cu; w.khop(h); assert.ok(w.me(h).tt.lop);
});
t('K19-E5 công tắc: tắt CHO_THU_THACH hoặc CHO_THANH_TICH thì không hiện, không đếm, thầy không mở được; bật lại thì số cũ còn nguyên', () => {
  const w = the({ em: 2 }), h = w.ds[0], id = w.moTC({ muc: 20 }); w.lam(h); const luu = J(w.js(h));
  ['CHO_THU_THACH', 'CHO_THANH_TICH'].forEach((k) => { w.set({ [k]: 'KHONG' }); eq((w.me(h) || {}).tt, undefined); err(w.em(h, 'thuThach')); eq((w.lam(h).xp || {}).tt, undefined); eq(J(w.js(h)), luu, k); err(w.gv('adminThuThachLuu', { tc: { id, lop: '12A1', loai: 'BAI', muc: 20, den: '20/01/2027' } })); w.set({ [k]: 'CO' }); });
  eq(w.me(h).tt.lop.cuaEm, 1);
});
t('K19-E6 giữ dữ liệu gọn: qua 8 thử thách chỉ giữ 6 gần nhất, cái đang chạy không bị xóa; phiên bản hiện hành, có tính năng thuThach; máy chủ 1.19.5 không có', () => {
  const w = the({ em: 2 }), [a, b] = w.ds; let id; for (let i = 0; i < 8; i++) { id = w.moTC({ muc: 10, den: vn(w.ngay(6)) }); w.gop(b, id, 9); w.lam(a); eq(w.me(b).tt.moiNhan.id, id); w.tua(DAY); }
  const s = w.js(a); eq(Object.keys(s.gop).length, 6); assert.ok(s.gop[id]); eq(w.js(b).nhan.length, 6); eq(w.nk(b, 'THU_THACH').length, 8); w.me(b); eq(w.nk(b, 'THU_THACH').length, 8, 'bỏ mã cũ khỏi danh sách đã nhận không làm thưởng lại'); w.khop(b);
  const p = ok(w.g.call('publicConfig')); eq(p.version, require('./version').APP_VERSION); assert.ok(p.features.includes('thuThach')); assert.ok(!ok(the({ code: codeCu() }).g.call('publicConfig')).features.includes('thuThach'));
});

console.log(`\npha19-kiem-thu: ${dat} đạt, ${truot} trượt, ${ghiNhan.length} ghi nhận` + (ghiNhan.length ? ' (' + ghiNhan.join(', ') + ')' : ''));
