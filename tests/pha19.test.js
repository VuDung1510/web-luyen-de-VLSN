// Test Pha 19 (người làm) — Thử thách tháng và thử thách lớp. node tests/pha19.test.js
// Dữ liệu tự soạn (kho giả tests/fixtures/kho-gia.js), không có PIN hay nội dung đề thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 14).join('\n    ')); process.exitCode = 1; }
}
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const err = (r) => { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; };
const eq = assert.strictEqual;
const same = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m);
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const payload = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const DAY = 86400e3, GIO = 3600e3;
const col = (name) => K.HEADER.indexOf(name);
const vn = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}

/** Thế giới thử: đồng hồ đặt ở 09:00 (giờ VN) ngày o.ngay; HS0001 + thêm em cho đủ o.em ở lớp 12A1. */
function world(o = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.now = () => g.Date.now();
  w.den = (ngay) => { g._tua(Date.parse(ngay + 'T02:00:00Z') - w.now()); w.xoa(); };
  w.xoa = () => { Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; }); if (g.__MEMO) g.__MEMO(); };
  w.gv = (a, b) => { w.xoa(); return g.call(a, Object.assign({ token: ok(g.call('loginAdminPassword', { password: pwOf(g) })).token }, b || {})); };
  w.set = (s) => ok(w.gv('adminSaveSettings', { settings: s }));
  w.set(Object.assign({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG', CHO_NHOM: 'KHONG', CHO_LUYEN_TAP: 'CO' }, o.set));
  ok(w.gv('adminDeleteExam', { examId: 'DEMAU' }));
  const rows = [];
  for (let i = 0; i < 40; i++) rows.push(K.row({ phan: 1, cau: i + 1, dapAn: 'ABCD'[i % 4], nguon: 'Nguồn TC', ch: i % 2, bai: 0 }));
  const k = K.install(g, { rows, missingImages: 0 });
  let r; do { r = ok(w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  w.by = Object.fromEntries(k.rows.map((x) => [x[0], x]));
  w.dung = (m) => String(w.by[m][col('Đáp án')]).trim();
  w.sai = (m) => (w.dung(m) === 'A' ? 'B' : 'A');
  w.call = (a, b, h) => {
    w.xoa(); const u = h || w.a;
    const go = () => g.call(a, Object.assign({ token: u.tok }, b || {}));
    let x = u.tok ? go() : { ok: false, error: 'AUTH' };
    if (!x.ok && /^AUTH/.test(x.error)) { u.tok = ok(g.call('loginPin', { studentId: u.id, pin: g.pinOf_(g.findStudent_(u.id)) })).token; x = go(); }
    return x;
  };
  w.hs = (hoTen, lop) => ({ id: ok(w.gv('adminSaveStudent', { student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id });
  w.a = { id: 'HS0001' };
  w.em = [w.a];
  for (let i = 2; i <= (o.em || 1); i++) w.em.push(w.hs('Em Số ' + String(i).padStart(2, '0')));
  /** Làm đề tự tạo n câu, đúng hết (fn = đáp án khác), ở lại phut phút. */
  w.lam = (h, o2 = {}) => {
    const s = ok(w.call('practiceStart', { kieu: 'TU_TAO', so: { TN: o2.n || 6 }, phut: 10 }, h));
    const q = payload(s.attemptToken).qids, ans = {};
    q.forEach((m, i) => { const v = (o2.fn || w.dung)(m, i); if (v != null) ans[i + 1] = v; });
    g._tua((o2.phut == null ? 5 : o2.phut) * 60e3);
    const body = { attemptToken: s.attemptToken, answers: ans };
    const res = ok(w.call('submitExam', body, h));
    return Object.assign(res, { body, qids: q });
  };
  w.me = (h) => ok(w.call('xpMe', {}, h));
  w.tc = (h) => ok(w.call('thuThach', {}, h));
  w.table = (n) => { const d = g._sheets[n]._data(); return d.slice(1).map((x) => Object.fromEntries(d[0].map((hd, i) => [hd, x[i]]))); };
  w.tt = (h) => w.table('ThanhTich').find((x) => x['Mã HS'] === (h || w.a).id) || {};
  w.js = (h) => JSON.parse(w.tt(h)['Thử thách (JSON)'] || '{}');
  w.mo = (x) => ok(w.gv('adminThuThachLuu', { tc: Object.assign({ lop: '12A1', loai: 'BAI', muc: 10, den: vn(w.ngay(13)), loiHua: '' }, x) })).id;
  w.ngay = (n) => new Date(w.now() + 7 * GIO + n * DAY).toISOString().slice(0, 10);
  /** Ghi thẳng phần góp của em (tuần 1). */
  w.gop = (h, id, n) => { g.withLock_(() => { const row = g.xpRowOf_(h.id, true), s = g.xpState_(row, w.now()); s.tt.gop[id] = [n]; s.ttDoi = true; g.xpSave_(h.id, row, s, w.now()); }); w.xoa(); };
  /** Ghi thẳng lịch học: các ngày đã học trong tháng. */
  w.lich = (h, ds, loai) => { g.withLock_(() => { const row = g.xpRowOf_(h.id, true), s = g.xpState_(row, w.now()); s.ch.lich = {}; ds.forEach((d) => { s.ch.lich[d] = 'h'; }); (loai || []).forEach((d) => { s.ch.lich[d] = 't'; }); s.ch.ngayHoc = ds.slice().sort().pop() || ''; s.ch.so = 1; g.xpSave_(h.id, row, s, w.now()); }); w.xoa(); };
  w.log = (ma) => w.table('NhatKyXP').filter((x) => x['Loại'] === ma);
  w.den(o.ngay || '2027-03-01');
  return w;
}
const cong = (r, ma) => ((r.xp && r.xp.cong) || []).filter((c) => c.ma === ma).reduce((a, c) => a + c.xp, 0);
const ngays = (th, n) => Array.from({ length: n }, (_, i) => th + '-' + String(i + 1).padStart(2, '0'));

console.log('Pha 19 — Thử thách tháng và thử thách lớp (máy chủ):');

t('Cấu hình: phiên bản hiện hành, features "thuThach", trang ThuThach, cột cuối ThanhTich, 3 cài đặt sửa được và kiểm tra giá trị', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('thuThach')); eq(p.version, require('./version').APP_VERSION); eq(p.thuThach, true);
  eq(w.g._sheets.ThanhTich._data()[0].slice(-2)[0], 'Thử thách (JSON)');
  same(w.g._sheets.ThuThach._data()[0], ['Mã', 'Lớp', 'Loại', 'Mốc', 'Từ ngày', 'Đến ngày', 'Sĩ số lúc mở', 'Lời hứa của thầy', 'Trạng thái', 'Đạt lúc', 'Mở lúc']);
  assert.match(err(w.gv('adminSaveSettings', { settings: { THU_THACH_NGAY: '40' } })), /3 đến 31/);
  assert.match(err(w.gv('adminSaveSettings', { settings: { THU_THACH_XP_LOP: '500' } })), /0 đến 200/);
  w.set({ THU_THACH_NGAY: '15', THU_THACH_XP_LOP: '40' });
  eq(w.me().tt.thang.muc, 15);
});

t('TC-19.1 tháng: mốc 7 / 14 / 21, mỗi mốc thưởng một lần; 6, 13, 20 ngày chưa có; ngày dùng thẻ không tính; tem; sang tháng đếm lại', () => {
  const w = world();
  const nhan = {};
  for (let i = 1; i <= 22; i++) {
    w.den('2027-03-' + String(i).padStart(2, '0'));
    const r = w.lam(w.a), lan2 = i === 7 ? w.lam(w.a) : null;
    if (cong(r, 'THANG_MOC')) nhan[i] = cong(r, 'THANG_MOC');
    if (lan2) { eq(cong(lan2, 'THANG_MOC'), 0); eq(lan2.xp.tt, undefined, 'bài thứ hai trong ngày không báo lại'); }
    if (i === 6) { same(r.xp.tt.thang.moi, []); eq(r.xp.tt.thang.ke, 7); }
    if (i === 14) { same(r.xp.tt.thang.moi, [14]); eq(r.xp.tt.thang.ngay, 14); eq(r.xp.tt.thang.ke, 21); }
    if (i === 21) { eq(r.xp.tt.thang.tem, 1); assert.ok(r.xp.huyHieu.moi.some((h) => h.id === 'tt1'), 'huy hiệu Tem đầu tiên'); }
  }
  same(nhan, { 7: 20, 14: 30, 21: 50 });
  same(w.js(), { th: { '2027-03': 3 }, tem: ['2027-03'], gop: {}, nhan: [] });
  eq(w.log('THANG_MOC').length, 3);
  eq(+w.tt()['Tổng XP'], w.table('NhatKyXP').reduce((a, x) => a + +x.XP, 0), 'tổng XP = nhật ký');
  const d = w.tc(); eq(d.lich.length, 31); eq(d.lich.filter((x) => x.loai === 'h').length, 22); same(d.tem, ['2027-03']);
  w.den('2027-04-01'); const r = w.lam(w.a);
  eq(r.xp.tt.thang.ngay, 1); eq(r.xp.tt.thang.th, '2027-04'); same(w.tc().tem, ['2027-03']);
  // ngày dùng thẻ giữ lửa không tính là ngày học
  const b = w.hs('Bạn Dùng Thẻ'); w.den('2027-05-10'); w.lich(b, ngays('2027-05', 6), ['2027-05-07', '2027-05-08', '2027-05-09']);
  w.den('2027-05-11'); eq(cong(w.lam(b), 'THANG_MOC'), 20, 'ngày học thứ 7');
});

t('TC-19.1b XP mốc tháng nằm ngoài trần ngày; bài sơ sài không tính ngày học', () => {
  const w = world({ set: { XP_TOI_DA_NGAY: '10' } });
  w.lich(w.a, ngays('2027-03', 6)); w.den('2027-03-08');
  const s = w.lam(w.a, { fn: () => null, phut: 0 }); eq(cong(s, 'THANG_MOC'), 0); eq(w.me().tt.thang.ngay, 6);
  const r = w.lam(w.a); eq(cong(r, 'LUYEN'), 10); eq(cong(r, 'THANG_MOC'), 20); eq(w.me().homNay, 30);
});

t('TC-19.2 mục tiêu tháng: 28 / 30 / 31 ngày là 21; tháng 2 nghỉ Tết 10 ngày là 14 (mốc 5 / 10 / 14); nghỉ gần hết tháng thì không có thử thách', () => {
  const w = world();
  const l = (th) => { w.xoa(); return w.g.tcThangLuat_(th); };
  same([l('2027-02').muc, l('2027-04').muc, l('2027-01').muc], [21, 21, 21]); same(l('2027-01').moc, [7, 14, 21]);
  w.set({ CHUOI_NGAY_NGHI: '03/02/2027-12/02/2027' });
  same([l('2027-02').muc, l('2027-02').nghi], [14, 10]); same(l('2027-02').moc, [5, 10, 14]);
  w.set({ CHUOI_NGAY_NGHI: '01/03/2027-29/03/2027' });
  eq(l('2027-03').muc, 0); eq(w.me().tt.thang, null); eq(w.lam(w.a).xp.tt, undefined);
});

t('TC-19.2b thầy thêm ngày nghỉ giữa tháng: mốc giảm, mốc đã nhận không nhận lại, không mất', () => {
  const w = world();
  w.lich(w.a, ngays('2027-03', 13)); w.den('2027-03-14');
  eq(cong(w.lam(w.a), 'THANG_MOC'), 50, '14 ngày: nhận mốc 7 và 14 cùng lúc (web mới bật giữa tháng)');
  w.set({ CHUOI_NGAY_NGHI: '16/03/2027-25/03/2027' }); // 21 ngày còn lại → ⌈0,75 × 21⌉ = 16
  eq(w.me().tt.thang.muc, 16); eq(w.me().tt.thang.nhan, 2);
  w.den('2027-03-26'); eq(cong(w.lam(w.a), 'THANG_MOC'), 0, '15 ngày');
  w.den('2027-03-27'); eq(cong(w.lam(w.a), 'THANG_MOC'), 50, '16 ngày: mốc cuối');
  eq(w.log('THANG_MOC').length, 3);
});

t('TC-19.3 lớp, loại BÀI: chỉ đếm từ lúc mở; bài sơ sài không tính; nộp trùng không đếm hai lần; lớp khác không tính', () => {
  const w = world({ em: 3 });
  w.lam(w.a);
  const id = w.mo({ muc: 10 });
  eq(w.me().tt.lop.tong, 0); eq(w.me().tt.lop.cuaEm, 0);
  const r = w.lam(w.a); eq(r.xp.tt.lop.them, 1); eq(r.xp.tt.lop.tong, 1); eq(r.xp.tt.lop.soBan, 1); eq(r.xp.tt.lop.siSo, 3);
  ok(w.call('submitExam', r.body)); eq(w.me().tt.lop.tong, 1, 'nộp lại cùng lượt');
  w.lam(w.a, { fn: () => null, phut: 0 }); eq(w.me().tt.lop.tong, 1, 'bài trống');
  w.lam(w.a, { fn: w.sai }); eq(w.me().tt.lop.tong, 1, 'sai hết');
  const b = w.hs('Bạn Lớp Khác', '12A2'); w.lam(b); eq(w.me(b).tt.lop, null); eq(w.me().tt.lop.tong, 1);
  same(w.js().gop[id], [1]);
});

t('TC-19.3b loại NGÀY: mỗi ngày một lần; loại CÂU SỬA: câu lên màu trong Sổ tay, làm lại không tính lại', () => {
  const w = world({ em: 2 });
  w.mo({ loai: 'NGAY', muc: 20 });
  w.lam(w.a); w.lam(w.a); eq(w.me().tt.lop.cuaEm, 1);
  w.den('2027-03-02'); w.lam(w.a); eq(w.me().tt.lop.cuaEm, 2);
  const v = world({ em: 2 }), id = v.mo({ loai: 'SUA', muc: 20 });
  v.lam(v.a, { fn: (m, i) => (i < 3 ? v.sai(m) : v.dung(m)) }); eq(v.me().tt.lop.cuaEm, 0, 'mới sai, chưa sửa');
  v.den('2027-03-02');
  const nb = ok(v.call('notebook')), sai = nb.items.filter((x) => x.mau === 'do'); eq(sai.length, 3);
  const s = ok(v.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'ON_NHANH' })), q = payload(s.attemptToken).qids, ans = {};
  q.forEach((m, i) => { ans[i + 1] = v.dung(m); }); v.g._tua(10 * 60e3);
  const r = ok(v.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  const n = r.xp.cong.find((c) => c.ma === 'KHAC_PHUC').so; assert.ok(n >= 1); eq(r.xp.tt.lop.them, n); eq(v.js().gop[id][0], n);
});

t('TC-19.4 trần mỗi em và phần tối thiểu tính theo sĩ số lúc mở; em vẫn thấy đủ số mình làm; tổng chỉ tính tới trần', () => {
  const w = world({ em: 4 }), id = w.mo({ muc: 10 }); // trần ⌈4×10/4⌉ = 10, tối thiểu ⌈10/4/2⌉ = 2
  same([w.me().tt.lop.toiDa, w.me().tt.lop.toiThieu], [10, 2]);
  const v = world({ em: 31 }), i2 = v.mo({ muc: 200 });
  same([v.me().tt.lop.toiDa, v.me().tt.lop.toiThieu], [26, 4], 'ví dụ trong đặc tả');
  v.gop(v.a, i2, 40); v.gop(v.em[1], i2, 5);
  const m = v.me().tt.lop; same([m.tong, m.cuaEm, m.soBan], [31, 40, 2]);
  const ct = ok(v.gv('adminThuThach', { id: i2 })); same([ct.hocSinh[0].gop, ct.hocSinh[0].tinh], [40, 26]); eq(ct.tuan[0], 31); eq(ct.tc.du, 2);
  assert.ok(id);
});

t('TC-19.4b hai em nộp xen nhau: phần góp của cả hai còn đủ', () => {
  const w = world({ em: 3 }); w.mo({ muc: 10 });
  const s = [w.em[0], w.em[1]].map((h) => [h, ok(w.call('practiceStart', { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 }, h))]);
  w.g._tua(300e3);
  s.forEach(([h, x]) => { const a = {}; payload(x.attemptToken).qids.forEach((m, i) => { a[i + 1] = w.dung(m); }); ok(w.g.call('submitExam', { token: h.tok, attemptToken: x.attemptToken, answers: a })); });
  eq(w.me().tt.lop.tong, 2); eq(w.me().tt.lop.soBan, 2);
});

t('TC-19.5 đạt mốc: em nộp bài cuối nhận ngay; bạn khác nhận khi mở trang; mỗi em một lần; em góp thiếu làm tiếp thì được; huy hiệu', () => {
  const w = world({ em: 3 }), [a, b, c] = w.em, id = w.mo({ muc: 12, loiHua: '  Thầy chữa   một đề ' }); // tối thiểu 2, trần 16
  w.gop(a, id, 5); w.gop(b, id, 6); w.gop(c, id, 0);
  eq(w.me(b).tt.lop.tt, 'MO');
  const xb = w.me(b).xp, r = w.lam(c); // tổng 12, em c mới góp 1
  eq(r.xp.tt.lop.datMoi, 1); eq(r.xp.tt.lop.nhan, 0); eq(cong(r, 'THU_THACH'), 0, 'góp chưa đủ phần tối thiểu');
  eq(w.table('ThuThach')[0]['Trạng thái'], 'DAT');
  const mb = w.me(b); same(mb.tt.moiNhan, { id, xp: 50 }); eq(mb.xp, xb + 50); eq(mb.tt.lop.daNhan, 1); eq(mb.tt.lop.loiHua, 'Thầy chữa một đề');
  const m2 = w.me(b); eq(m2.tt.moiNhan, undefined); eq(m2.xp, xb + 50);
  assert.ok(JSON.parse(w.tt(b)['Huy hiệu (JSON)']).co.ttLop); 
  const r2 = w.lam(c); eq(cong(r2, 'THU_THACH'), 50, 'góp thêm thì đủ'); assert.ok(r2.xp.huyHieu.moi.some((h) => h.id === 'ttLop'));
  eq(cong(w.lam(c), 'THU_THACH'), 0); w.me(a); w.me(a);
  eq(w.log('THU_THACH').length, 3);
  eq(w.me(c).tt.lop.tt, 'DAT'); assert.ok(w.me(c).tt.lop.tong > 12, 'vẫn đếm tiếp tới hạn');
});

t('TC-19.5b hạn nhận: hết 14 ngày sau ngày đạt vẫn được, ngày 15 thì hết; hết hạn chưa đạt thì HET, không ghi đè', () => {
  const w = world({ em: 3 }), [a, b, c] = w.em, id = w.mo({ muc: 12, den: vn('2027-03-08') });
  [a, b, c].forEach((h) => w.gop(h, id, 4)); w.me(a);
  eq(w.table('ThuThach')[0]['Trạng thái'], 'DAT', 'trang chủ tự chốt khi tổng đã đủ');
  w.den('2027-03-15'); eq(w.me(b).tt.moiNhan.xp, 50, 'ngày thứ 14');
  w.den('2027-03-16'); eq(w.me(c).tt.moiNhan, undefined); eq(w.me(c).tt.lop, null);
  const v = world({ em: 3 }), i2 = v.mo({ muc: 100, den: vn('2027-03-08') }); v.gop(v.a, i2, 40);
  v.den('2027-03-09'); eq(v.me().tt.lop, null, 'hết hạn: trang chủ thôi hiện'); const t = v.tc(); eq(t.lop, null); same([t.truoc.tt, t.truoc.tong, t.truoc.cuaEm], ['HET', 40, 40]);
  v.lam(v.a); eq(v.tc().truoc.cuaEm, 40, 'hết hạn thì thôi đếm');
});

t('TC-19.5c em chuyển lớp, bị khóa: tổng chưa đạt thì trừ ra; đã đạt thì không lùi; em đã góp đủ vẫn nhận', () => {
  const w = world({ em: 3 }), [a, b, c] = w.em, id = w.mo({ muc: 12 });
  w.gop(a, id, 5); w.gop(b, id, 6); eq(w.me().tt.lop.tong, 11);
  const row = (h) => w.g.readTable_('HocSinh').find((x) => x.id === h.id);
  const sua = (h, o) => { const r = row(h); ok(w.gv('adminSaveStudent', { student: Object.assign({ id: h.id, hoTen: r.hoTen, lop: r.lop, ngaySinh: r.ngaySinh || '02/02/2008', trangThai: r.trangThai }, o) })); };
  sua(b, { lop: '12A2' }); eq(w.me().tt.lop.tong, 5); sua(b, { lop: '12A1' }); eq(w.me().tt.lop.tong, 11);
  w.lam(c); eq(w.table('ThuThach')[0]['Trạng thái'], 'DAT');
  sua(b, { lop: '12A2' }); eq(w.me().tt.lop.tt, 'DAT', 'không lùi'); eq(w.me(b).tt.moiNhan.xp, 50);
});

t('TC-19.6 thầy: kiểm tra dữ liệu khi mở; mỗi lớp một thử thách; sửa mốc / ngày / lời hứa; đổi loại chỉ khi chưa ai góp; hạ mốc dưới tổng thì đạt; kết thúc sớm', () => {
  const w = world({ em: 3 }), luu = (x) => w.gv('adminThuThachLuu', { tc: Object.assign({ lop: '12A1', loai: 'BAI', muc: 20, den: vn(w.ngay(13)) }, x) });
  assert.match(err(luu({ loai: 'XYZ' })), /việc cả lớp/); assert.match(err(luu({ muc: 5 })), /10 đến 5000/); assert.match(err(luu({ muc: '12.5' })), /Mốc/);
  assert.match(err(luu({ den: 'hôm nào' })), /Ngày kết thúc/); assert.match(err(luu({ den: '31/02/2027' })), /Ngày kết thúc/);
  assert.match(err(luu({ den: vn(w.ngay(5)) })), /7 đến 31/); assert.match(err(luu({ den: vn(w.ngay(31)) })), /7 đến 31/);
  assert.match(err(luu({ lop: '12Z' })), /lớp có học sinh/); assert.match(err(luu({ loiHua: 'x'.repeat(121) })), /120/);
  w.set({ BAT_SO_TAY: 'KHONG' }); assert.match(err(luu({ loai: 'SUA' })), /Sổ tay đang tắt/); w.set({ BAT_SO_TAY: 'CO' });
  const id = ok(luu({ den: vn(w.ngay(6)) })).id; assert.match(err(luu({})), /đang có một thử thách/);
  ok(luu({ id, loai: 'NGAY', muc: 30, den: vn(w.ngay(30)), loiHua: 'Hứa' })); const x = ok(w.gv('adminThuThach')).ds[0]; same([x.loai, x.muc, x.loiHua, x.con], ['NGAY', 30, 'Hứa', 30]);
  ok(luu({ id, loai: 'BAI', muc: 30 })); w.gop(w.a, id, 12); assert.match(err(luu({ id, loai: 'NGAY', muc: 30 })), /không đổi loại/);
  eq(ok(luu({ id, muc: 12 })).dat, true); assert.match(err(luu({ id, muc: 50 })), /đã xong/); assert.match(err(w.gv('adminThuThachKet', { id })), /đã xong/);
  const i2 = ok(luu({ muc: 40 })).id; ok(w.gv('adminThuThachKet', { id: i2 })); assert.ok(!ok(w.gv('adminThuThach')).ds.some((d) => d.id === i2)); eq(w.me().tt.lop.id, id);
});

t('TC-19.6b học sinh không gọi được lệnh của thầy, không nhận tên hay số của bạn; tắt công tắc thì không hiện, không đếm', () => {
  const w = world({ em: 4 }), id = w.mo({ muc: 40 }); w.gop(w.em[1], id, 7);
  ['adminThuThach', 'adminThuThachLuu', 'adminThuThachKet'].forEach((a) => assert.match(err(w.call(a, { id, tc: {} })), /quyền giáo viên/));
  err(w.g.call('thuThach', {}));
  const s = JSON.stringify([w.me().tt, w.tc(), w.lam(w.a).xp.tt]); assert.ok(!/Em Số|HS000/.test(s), s); eq(JSON.parse(s)[0].lop.tong, 7);
  w.set({ CHO_THU_THACH: 'KHONG' }); eq(w.me().tt, undefined); assert.match(err(w.call('thuThach')), /đang tắt/); eq(ok(w.g.call('publicConfig')).thuThach, false);
  const cu = JSON.stringify(w.js()); eq(w.lam(w.a).xp.tt, undefined); eq(JSON.stringify(w.js()), cu);
  w.set({ CHO_THU_THACH: 'CO', CHO_THANH_TICH: 'KHONG' }); err(w.call('thuThach'));
});

t('TC-19.6c thầy xem: bảng tháng theo lớp, chi tiết từng tuần, dự kiến ngày đạt', () => {
  const w = world({ em: 4 }); w.lich(w.a, ngays('2027-03', 14)); w.lich(w.em[1], ngays('2027-03', 7));
  w.den('2027-03-15'); const id = w.mo({ muc: 20, den: vn('2027-03-31') });
  w.lam(w.em[2]); w.den('2027-03-23'); w.lam(w.em[2]); w.lam(w.em[3]);
  const d = ok(w.gv('adminThuThach')); same(d.lops.find((l) => l.lop === '12A1').moc, [2, 1, 0]); same(d.thang.moc, [7, 14, 21]);
  const c = ok(w.gv('adminThuThach', { id })); same(c.tuan, [1, 2]); eq(c.tc.tong, 3); eq(c.tc.duKien.pct, 28); eq(c.hocSinh.find((h) => h.id === w.a.id).ngay, 14);
  w.gop(w.a, id, 15); same(ok(w.gv('adminThuThach', { id })).tc.duKien, { ngay: '2027-03-24' });
});

t('TC-19.7 lớp không có thử thách: nộp bài chỉ thêm một lần đọc trang ThuThach, không ghi thêm trang nào; Sheet cũ thiếu trang / cột vẫn chạy', () => {
  const w = world({ em: 2 }); w.lam(w.a); w.lam(w.a);
  const s = ok(w.call('practiceStart', { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 })), a = {}; payload(s.attemptToken).qids.forEach((m, i) => { a[i + 1] = w.dung(m); });
  w.g._tua(300e3); w.xoa(); w.g._resetStats(); ok(w.g.call('submitExam', { token: w.a.tok, attemptToken: s.attemptToken, answers: a }));
  eq(w.g._stats.reads.ThuThach, 1); eq(w.g._stats.writes.ThuThach, undefined); eq(w.g._stats.writes.ThanhTich, 1);
  const x = world({ em: 2 }); delete x.g._sheets.ThuThach; x.g._sheets.ThanhTich._data().forEach((r) => r.splice(r.length - 2, 2)); x.xoa();
  eq(x.me().tt.lop, null); eq(x.lam(x.a).xp.tt.thang.ngay, 1); x.mo({}); x.lam(x.a); eq(x.me().tt.lop.tong, 1); eq(x.g._sheets.ThanhTich._data()[0].slice(-2)[0], 'Thử thách (JSON)');
});

t('Thử thách mới hết hạn chưa đạt: thử thách cũ (đã đạt, chưa tới ngày kết thúc) không hiện lại', () => {
  const w = world({ em: 3 }), cu = w.mo({ muc: 10, den: vn(w.ngay(20)) }); w.gop(w.em[1], cu, 9); w.lam(w.a); eq(w.me().tt.lop.tt, 'DAT');
  const moi = w.mo({ muc: 40, den: vn(w.ngay(6)) }); eq(w.me().tt.lop.id, moi); eq(w.tc().truoc.id, cu);
  w.g._tua(7 * DAY); w.xoa(); eq(w.me().tt.lop, null); const x = w.tc(); eq(x.lop, null); same([x.truoc.id, x.truoc.tt], [moi, 'HET']);
});

t('Soát G-1: ghi trang ThuThach lỗi → mốc tháng vẫn có XP + nhật ký + dòng báo, phần góp còn; trang chủ chốt đạt sau', () => {
  const w = world({ em: 2 }); w.lich(w.a, ngays('2027-03', 6)); w.den('2027-03-20'); const id = w.mo({ muc: 10 }); w.gop(w.em[1], id, 9);
  const cu = w.g.updateRow_; w.g.updateRow_ = function (sh) { if (sh === 'ThuThach') throw new Error('Sheets bận'); return cu.apply(null, arguments); };
  const x = w.lam(w.a).xp; w.g.updateRow_ = cu;
  assert.ok(x.cong.some((c) => c.ma === 'THANG_MOC' && c.xp === 20)); same(x.tt.thang.moi, [7]); eq(w.js().th['2027-03'], 1);
  eq(w.g._sheets.NhatKyXP._data().filter((r) => r.includes('THANG_MOC')).length, 1);
  const t = w.me().tt; eq(t.lop.tt, 'DAT'); eq(t.lop.cuaEm, 1); eq(t.lop.daNhan, w.js().nhan.length);
});

t('Soát G-2: khóa bận lúc nhận thưởng → trang chủ vẫn có tiến độ, lần sau nhận', () => {
  const w = world({ em: 2 }), id = w.mo({ muc: 10 }); w.gop(w.em[1], id, 4); w.gop(w.a, id, 5); w.lam(w.a);
  w.gop(w.em[1], id, 6); w.xoa();
  const cu = w.g.withLock_; w.g.withLock_ = () => { throw new Error('Máy chủ đang bận'); };
  const t = w.g.tcTrangChu_(w.g.findStudent_(w.a.id), w.now()); w.g.withLock_ = cu;
  eq(t.lop.id, id); assert.ok(t.thang); eq(t.moiNhan, undefined); w.xoa(); eq(w.me().tt.lop.daNhan, 1);
});

t('Soát G-3: loại câu sửa cần cả Sổ tay và Luyện tập; đang chạy thì vẫn sửa được ngày, lời hứa', () => {
  const w = world({ em: 2 }), id = w.mo({ loai: 'SUA', muc: 20 });
  w.set({ CHO_LUYEN_TAP: 'KHONG' }); eq(ok(w.gv('adminThuThach')).suaTat, 'Luyện tập');
  ok(w.gv('adminThuThachLuu', { tc: { id, lop: '12A1', loai: 'SUA', muc: 20, den: vn(w.ngay(9)), loiHua: 'Mới' } })); ok(w.gv('adminThuThachKet', { id }));
  assert.match(err(w.gv('adminThuThachLuu', { tc: { lop: '12A1', loai: 'SUA', muc: 20, den: vn(w.ngay(9)), loiHua: '' } })), /Luyện tập đang tắt/);
});

t('Soát G-4: hạ mục tiêu sau ngày học cuối tháng → tháng sau bù mốc và tem; đã nhận đủ rồi tăng mục tiêu thì không đòi thêm', () => {
  const w = world({ em: 2 }); w.lich(w.a, ngays('2027-03', 13)); w.den('2027-03-20'); w.lam(w.a); eq(w.js().th['2027-03'], 2);
  w.set({ THU_THACH_NGAY: '14' }); const h = w.me().tt.thang; same([h.ngay, h.muc, h.nhan, h.ke, h.tem], [14, 14, 2, 0, 0]);
  w.den('2027-04-01'); const x = w.lam(w.a).xp; assert.ok(x.cong.some((c) => c.ma === 'THANG_MOC' && c.xp === 50)); same(w.js().tem, ['2027-03']);
  const y = world({ em: 2, set: { THU_THACH_NGAY: '3' } }); y.lich(y.a, ngays('2027-03', 2)); y.den('2027-03-20'); y.lam(y.a); eq(y.js().th['2027-03'], 3);
  y.set({ THU_THACH_NGAY: '21' }); eq(y.me().tt.thang.ke, 0);
});

t('Soát G-6, G-8: cờ giam khi mục tiêu bị hạ; thưởng lớp 0 XP thì không có dòng XP, không ghi nhật ký, vẫn tính đã nhận', () => {
  const w = world({ em: 2, set: { THU_THACH_XP_LOP: '0' } }); eq(w.me().tt.thang.giam, 0);
  const id = w.mo({ muc: 10 }); w.gop(w.em[1], id, 5); w.gop(w.a, id, 4); w.lam(w.a); w.gop(w.em[1], id, 6); w.lam(w.a);
  const m = w.me().tt.lop; eq(m.tt, 'DAT'); eq(m.daNhan, 1); eq(w.g._sheets.NhatKyXP._data().filter((r) => r.includes('THU_THACH')).length, 0);
  w.set({ THU_THACH_NGAY: '31' }); eq(w.me().tt.thang.giam, 1);
});

t('KT-1: thuThachXem ghi mức đã xem (1 chưa nhận, 2 đã nhận), chỉ thử thách đã đạt, gọi lại không ghi thêm', () => {
  const w = world({ em: 2 }), id = w.mo({ muc: 10 }); eq(ok(w.call('thuThachXem', { id })), false); w.gop(w.em[1], id, 9); w.lam(w.a);
  eq(w.me().tt.lop.daXem, 0); eq(ok(w.call('thuThachXem', { id })), true); eq(w.me().tt.lop.daXem, w.js().nhan.includes(id) ? 2 : 1);
  w.xoa(); w.g._resetStats(); ok(w.g.call('thuThachXem', { token: w.a.tok, id })); eq(w.g._stats.writes.ThanhTich, undefined); err(w.g.call('thuThachXem', { id }));
});

t('Khách hàng: bài luyện làm vội → ngayKhong ghi cần mấy câu, mấy phút; hôm nay đã có ngày học thì không nhắc; tháng trước còn số ngày', () => {
  const w = world({ em: 2 }); same(w.lam(w.a, { phut: 1 }).xp.ngayKhong, { cau: 3, phut: 4 }); eq(w.lam(w.a).xp.ngayKhong, undefined); eq(w.lam(w.a, { phut: 1 }).xp.ngayKhong, undefined);
  eq(w.tc().thangTruoc, null); w.den('2027-04-02'); same(w.tc().thangTruoc, { th: '2027-03', ngay: 1, nhan: 0 });
});

t('Khách hàng: "Ôn trước giờ kiểm tra" — loại lỗi đứng đầu không dựng được câu nào thì lấy mọi câu sai; không còn câu nào thì báo câu dễ hiểu', () => {
  const w = world({ em: 2 }); w.lam(w.a, { n: 8, fn: (m, i) => (i < 6 ? w.sai(m) : w.dung(m)) }); w.den('2027-03-02');
  const its = ok(w.call('notebook')).items; ok(w.call('notebookTag', { items: its.slice(0, 4).map((x) => ({ key: x.key, ma: 'DOC_DE' })) }));
  const top = ok(w.call('notebook')).tongHop.saiNgoo[0]; eq(top.ma, 'DOC_DE'); assert.notStrictEqual(top.mau, 'xanh');
  const cu = w.g.nbRedoQid_, cs = w.g.nbSimilar_; w.g.nbSimilar_ = () => null; w.g.nbRedoQid_ = (x, c) => (x.loi.ma === 'DOC_DE' ? null : cu(x, c));
  const s = ok(w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'ON_NHANH' })); eq(s.questions.length, 2);
  w.g.nbRedoQid_ = () => null; assert.match(err(w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'ON_NHANH' })), /Em làm một đề nhanh/);
  w.g.nbRedoQid_ = cu; w.g.nbSimilar_ = cs;
});

t('Thầy chốt 23/12: đề khắc phục dưới 1/3 thời gian → vẫn có XP sửa câu, không góp cho lớp và nói rõ cần mấy phút; đúng 1/3 thì góp; không có thử thách câu sửa thì không nhắc', () => {
  const chay = (loai, giay) => {
    const w = world({ em: 2 }), id = w.mo({ loai, muc: 20 }); w.lam(w.a, { fn: (m, i) => (i < 3 ? w.sai(m) : w.dung(m)) }); w.den('2027-03-02');
    const s = ok(w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'ON_NHANH' })), p = payload(s.attemptToken), ans = {}; eq(p.dur, 420);
    p.qids.forEach((m, i) => { ans[i + 1] = w.dung(m); }); w.g._tua(giay * 1e3);
    const x = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans })).xp, k = x.cong.find((c) => c.ma === 'KHAC_PHUC'); assert.ok(k.xp > 0);
    return { tt: x.tt || {}, so: k.so, gop: ((w.js().gop || {})[id] || []).reduce((a, b) => a + b, 0) };
  };
  const a = chay('SUA', 60); same(a.tt.nhanh, { so: a.so, phut: 3 }); eq(a.tt.lop, undefined); eq(a.gop, 0);
  const b = chay('SUA', 141); eq(b.tt.nhanh, undefined); eq(b.tt.lop.them, b.so); eq(b.gop, b.so);
  eq(chay('NGAY', 60).tt.nhanh, undefined);
});

t('Dữ liệu hỏng: ô Thử thách, dòng ThuThach bị sửa tay → trang chủ, nộp bài, trang thầy không vỡ', () => {
  const w = world({ em: 2 }); w.mo({}); w.lam(w.a);
  const T = w.g._sheets.ThanhTich._data(), c = T[0].indexOf('Thử thách (JSON)');
  ['{', '[]', 'null', '{"gop":{"x":5},"th":[1],"tem":{},"nhan":7}'].forEach((v) => { T[1][c] = v; w.xoa(); w.me(); w.lam(w.a); w.tc(); ok(w.gv('adminThuThach')); });
  const S = w.g._sheets.ThuThach._data(); S.push(['X', '12A1', 'LẠ', 'abc', '', '', '', '', '', '', '']); S.push(['Y', '12A1', 'BAI', '50', '2027-03-01', '20/03/2027', '', '', '', '', '']); w.xoa();
  w.me(); w.lam(w.a); ok(w.gv('adminThuThach')); ok(w.gv('adminThuThach', { id: 'Y' }));
});

console.log(passed + ' ca đạt' + (process.exitCode ? ', CÓ LỖI' : ''));
