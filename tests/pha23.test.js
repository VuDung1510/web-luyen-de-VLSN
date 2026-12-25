// Test Pha 23 (người làm) — Cuốn lịch của em, phần máy chủ (docs/spec/pha-23-cuon-lich.md). node tests/pha23.test.js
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
  w.lich23 = (h) => ok(w.call('cuonLich', {}, h));
  w.luu = (b, h) => ok(w.call('cuonLichLuu', b, h));
  w.bit = (x, th) => Array.from({ length: 31 }, (_, i) => i + 1).filter((i) => (x.thang[th] ? x.thang[th].hoc : 0) & (1 << (i - 1)));
  w.den(o.ngay || '2026-12-01');
  return w;
}

const TO = (n, o) => Object.assign({ t: 'bien', g: 'kem', m: 'lam', d: 'lua', c: 'but', n: Array.from({ length: n }, (_, i) => ['sao', 10 + i, 20, 12, 15]) }, o);

console.log('Pha 23 — Cuốn lịch của em (máy chủ):');

t('Cấu hình: có cờ cuonLich, cột cuối thangHoc, trang CuonLich; Sheet cũ chưa có trang và cột vẫn chạy, tự tạo khi lưu lần đầu', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('cuonLich')); eq(p.version, require('./version').APP_VERSION);
  eq(w.g._sheets.ThanhTich._data()[0].slice(-1)[0], 'Ngày học theo tháng (JSON)');
  same(w.g._sheets.CuonLich._data()[0], ['Mã HS', 'Trang trí (JSON)', 'Ghi chú (JSON)', 'Cập nhật']);
  delete w.g._sheets.CuonLich;
  const x = w.lich23();
  same([x.homNay, x.dau, x.sua, x.tong, x.to, x.ghi, x.mo], ['2026-12-01', '2026-12', '2027-01', 4, {}, {}, 0]);
  w.luu({ thang: '2026-12', to: TO(2), ghi: { '2026-12-20': 'KT Bài 9' } });
  same(w.lich23().ghi, { '2026-12-20': 'KT Bài 9' });
});

t('TC-23.1, 23.2: một ngày học thêm đúng một nhãn; bài thứ hai cùng ngày không thêm; bài không nghiêm túc không khoanh', () => {
  const w = world();
  w.lam(w.a, { fn: () => null });
  let x = w.lich23(); same([w.bit(x, '2026-12'), x.tong], [[], 4]);
  w.lam(w.a); x = w.lich23(); same([w.bit(x, '2026-12'), x.tong], [[1], 5]);
  w.lam(w.a); x = w.lich23(); same([w.bit(x, '2026-12'), x.tong], [[1], 5]);
  w.den('2026-12-02'); w.lam(w.a); x = w.lich23(); same([w.bit(x, '2026-12'), x.tong], [[1, 2], 6]);
});

t('TC-23.3: ngày học cách hơn 42 ngày vẫn còn trên lịch, vẫn tính nhãn', () => {
  const w = world({ ngay: '2026-10-05' });
  w.lam(w.a); w.den('2026-10-06'); w.lam(w.a);
  w.den('2027-01-20'); w.lam(w.a); w.den('2027-01-21'); w.lam(w.a);
  assert.ok(!Object.keys(JSON.parse(w.tt()['Lịch ngày học (JSON)'] || w.tt()['Lịch học (JSON)'] || '{}')).some((d) => d < '2026-11'), 'lichHoc đã cắt ngày cũ');
  const x = w.lich23();
  same([w.bit(x, '2026-10'), w.bit(x, '2027-01'), x.dau, x.sua, x.tong], [[5, 6], [20, 21], '2026-10', '2027-02', 8]);
});

t('TC-23.4: lên từ 1.23.0: ngày trong lichHoc chuyển đủ (kể cả khi chỉ xem), ngày dùng thẻ không thành ngày học, chạy lại không cộng đôi', () => {
  const w = world({ ngay: '2026-12-10' });
  w.lich(w.a, ['2026-11-28', '2026-11-30', '2026-12-09'], ['2026-12-05']);
  const d = w.g._sheets.ThanhTich._data(), i = d[0].indexOf('Ngày học theo tháng (JSON)'); d.slice(1).forEach((r) => { r[i] = ''; });
  const x = w.lich23(), y = w.lich23();
  same([w.bit(x, '2026-11'), w.bit(x, '2026-12'), x.tong], [[28, 30], [9], 7]); eq(x.thang['2026-12'].the, 1 << 4); eq(y.tong, 7);
  w.lam(w.a); w.lam(w.a);
  const z = w.lich23(); same([w.bit(z, '2026-11'), w.bit(z, '2026-12'), z.tong], [[28, 30], [9, 10], 8]);
  same(JSON.parse(w.tt()['Ngày học theo tháng (JSON)']), { '2026-11': (1 << 27) | (1 << 29), '2026-12': (1 << 8) | (1 << 9), mo: 0 });
});

t('TC-23.5: mốc 7, 14, 21 mở tranh thứ 1, 2, 3 và có ĐẠT; mở rồi thì giữ khi sang tháng hay thầy tăng mục tiêu; mục tiêu 15 thì mốc 5, 10, 15', () => {
  const w = world();
  const thay = [];
  for (let i = 1; i <= 21; i++) { w.den('2026-12-' + String(i).padStart(2, '0')); w.lam(w.a); const x = w.lich23(); thay.push(x.mo + (x.thang['2026-12'].dat ? 'D' : '')); }
  eq(thay.join(' '), '0 0 0 0 0 0 1 1 1 1 1 1 1 2 2 2 2 2 2 2 3D');
  w.den('2027-01-05'); w.set({ THU_THACH_NGAY: '25' });
  const x = w.lich23(); same([x.mo, x.thang['2026-12'].dat], [3, 1]);
  const v = world({ set: { THU_THACH_NGAY: '15' } });
  same([v.lich23().thang['2026-12'].moc, v.lich23().thang['2026-12'].muc], [[5, 10, 15], 15]);
});

t('TC-23.6: lưu rồi đọc lại còn nguyên; gỡ nhãn thì dùng lại được; mỗi lần lưu chỉ đụng phần gửi lên', () => {
  const w = world();
  same(w.luu({ thang: '2026-12', to: TO(4) }), { tong: 4, boNhan: 0, ghi: {}, to: TO(4) });
  same(w.lich23().to['2026-12'], TO(4));
  eq(w.luu({ thang: '2027-01', to: TO(1) }).boNhan, 1);
  w.luu({ thang: '2026-12', to: TO(1) });
  eq(w.luu({ thang: '2027-01', to: TO(3) }).boNhan, 0);
  w.luu({ ghi: { '2026-12-24': 'Quà', '2027-01-02': 'Ôn' } }); w.luu({ ghi: { '2026-12-24': '' } });
  const x = w.lich23(); same([x.to['2026-12'].n.length, x.to['2027-01'].n.length, x.ghi], [1, 3, { '2027-01-02': 'Ôn' }]);
});

t('TC-23.7: dữ liệu giả bị chặn hoặc làm sạch, dữ liệu cũ không hỏng', () => {
  const w = world();
  w.luu({ thang: '2026-12', to: TO(2), ghi: { '2026-12-03': 'cũ' } });
  ['2026-11', '2027-02', '2028-01', 'abc', '2026-13', '__proto__', ''].forEach((th) => assert.match(err(w.call('cuonLichLuu', { thang: th, to: TO(1) })), /chưa mở/));
  const r = w.luu({ thang: '2026-12', to: { t: 'cucquang', g: '<b>', m: 5, d: null, c: ['x'], n: [['sao', -50, 9999, 900, -30], ['la', 1, 1, 10, 0], 'x', null, ['sao', 'NaN', 1, 1, 1], ['tim', '50', '60', '12', 'x']], xx: 1 } }).to;
  same(r, { t: 'dem', g: 'oly', m: 'luc', d: 'khoanh', c: 'phich', n: [['sao', 0, 175, 34, 330], ['tim', 50, 60, 12, 0]] });
  const g = w.luu({ ghi: { '2026-12-04': '=HYPERLINK("http://x")' + 'a'.repeat(80), '2026-12-05': ' a\n\tb\u202e ', '2026-12-32': 'x', '2026-02-30': 'x', '2029-01-01': 'x', constructor: 'x' } }).ghi;
  eq(Array.from(g['2026-12-04']).length, 24); eq(g['2026-12-05'], 'a b');
  same(w.lich23().ghi, { '2026-12-03': 'cũ', '2026-12-04': g['2026-12-04'], '2026-12-05': 'a b' });
  w.table('CuonLich').forEach((x) => { assert.strictEqual(x['Ghi chú (JSON)'][0], '{'); assert.strictEqual(x['Trang trí (JSON)'][0], '{'); }); // không ô nào bắt đầu bằng dấu =
  eq(w.table('CuonLich').length, 1);
  assert.match(err(w.g.call('cuonLich', {})), /^AUTH/); assert.match(err(w.g.call('cuonLichLuu', { thang: '2026-12', to: TO(1) })), /^AUTH/);
});

t('TC-23.8: ghi chú chỉ trả cho chính em đó; không lời gọi nào của bạn, của thầy trả về', () => {
  const w = world({ em: 2, set: { CHO_NHOM: 'CO' } });
  w.luu({ ghi: { '2026-12-09': 'BIMATCUAEM' } });
  const bi = (r) => assert.ok(!JSON.stringify(r).includes('BIMATCUAEM'));
  const b = w.em[1];
  ['cuonLich', 'xpMe', 'thuThach', 'home', 'bootstrap', 'nhomMe', 'huyHieu'].forEach((a) => bi(w.call(a, { studentId: 'HS0001', id: 'HS0001' }, b)));
  ['adminStudents', 'adminBootstrap', 'adminXpLop', 'adminThuThach', 'adminNhomList', 'adminStudentDetail'].forEach((a) => bi(w.gv(a, { lop: '12A1', id: 'HS0001', studentId: 'HS0001' })));
  w.luu({ ghi: { '2026-12-09': 'của B' } }, b);
  same([w.lich23().ghi, w.lich23(b).ghi], [{ '2026-12-09': 'BIMATCUAEM' }, { '2026-12-09': 'của B' }]);
});

t('TC-23.10: hạn đề và ngày thi đúng ngày; đề lớp khác, đề ẩn không hiện; đóng lúc 0 giờ thì hạn là hôm trước; đề đã nộp đánh dấu xong', () => {
  const w = world();
  const cau = [{ stt: 1, loai: 'TN', noiDung: 'x', A: '1', B: '2', C: '3', D: '4', dapAn: 'A', diem: 1 }];
  const de = (ten, ketThuc, lop, tt) => ok(w.gv('adminSaveExam', { exam: { tieuDe: ten, trangThai: tt || 'MO', thoiGian: 30, lop: lop || '', ketThuc, hienLoiGiai: 'NGAY' }, questions: cau })).id;
  de('Đề A', '20/12/2026 21:00'); de('Đề 0 giờ', '25/12/2026 00:00'); de('Đề 12A9', '21/12/2026 21:00', '12A9'); de('Đề ẩn', '22/12/2026 21:00', '', 'AN'); de('Không hạn', '');
  const h = w.lich23().han.filter((x) => x.loai === 'HAN');
  same(h.map((x) => [x.ngay, x.ten, x.xong, x.mo]), [['2026-12-20', 'Đề A', 0, 1], ['2026-12-24', 'Đề 0 giờ', 0, 1]]);
});

t('TC-23.11 (máy chủ): tắt Thử thách thì vẫn có lịch, không có XP mốc và thử thách lớp; tắt Thành tích thì báo tắt', () => {
  const w = world({ set: { CHO_THU_THACH: 'KHONG' } });
  w.lam(w.a); const x = w.lich23(); same([w.bit(x, '2026-12'), x.xp, x.tt], [[1], null, null]);
  w.set({ CHO_THANH_TICH: 'KHONG' }); err(w.call('cuonLich')); err(w.call('cuonLichLuu', { thang: '2026-12', to: TO(1) }));
});

t('TC-23.13: hai em, hai tháng lưu xen nhau không mất dữ liệu', () => {
  const w = world({ em: 3 });
  w.em.forEach((h, i) => { w.luu({ thang: '2026-12', to: TO(i + 1) }, h); w.luu({ thang: '2027-01', to: TO(1, { t: 'lab' }) }, h); });
  w.em.forEach((h, i) => { const x = w.lich23(h); same([x.to['2026-12'].n.length, x.to['2027-01'].t], [i + 1, 'lab']); });
  eq(w.table('CuonLich').length, 3);
});

t('TC-23.16: xóa học sinh thì hàng CuonLich của em đó mất, của bạn còn', () => {
  const w = world({ em: 3 });
  w.em.forEach((h) => w.luu({ ghi: { '2026-12-09': h.id } }, h));
  ok(w.gv('adminDeleteStudent', { id: w.em[1].id }));
  same(w.table('CuonLich').map((x) => x['Mã HS']), [w.em[0].id, w.em[2].id]);
});

t('Soát N1: trang ThanhTich của Sheet thật mới có 26 cột: máy chủ thêm cột rồi ghi, XP vẫn cộng', () => {
  const w = world(), sh = w.g._sheets.ThanhTich;
  sh._setData([sh._data()[0].slice(0, 26)]); sh._datCot(26); w.xoa();
  w.lam(w.a);
  const x = w.table('ThanhTich').find((r) => r['Mã HS'] === w.a.id);
  eq(Object.keys(x).length, 27); assert.ok(w.me().xp > 0, 'XP'); same(w.bit(w.lich23(), '2026-12'), [1]);
});

t('Soát V3: chỉ khai thi học kỳ 1 trong tháng này thì lịch vẫn mở tới tháng 5 và trang trí được tháng sau', () => {
  const w = world();
  ok(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'Thi học kỳ 1', ngay: '28/12/2026', lop: '12', soNgay: '' } }));
  const x = w.lich23();
  assert.ok(x.han.some((h) => h.loai === 'THI' && h.ngay === '2026-12-28')); same([x.cuoi, x.sua], ['2027-05', '2027-01']);
});

t('Soát nhẹ 4: đề thầy đóng trước hạn thì không còn hiện "Hạn nộp"', () => {
  const w = world(), cau = [{ stt: 1, loai: 'TN', noiDung: 'x', A: '1', B: '2', C: '3', D: '4', dapAn: 'A', diem: 1 }];
  const luu = (id, tt) => ok(w.gv('adminSaveExam', { exam: { id, tieuDe: 'Đóng sớm', trangThai: tt, thoiGian: 30, lop: '', ketThuc: '20/12/2026 21:00', hienLoiGiai: 'NGAY' }, questions: cau })).id;
  const id = luu('', 'MO'); eq(w.lich23().han.filter((h) => h.ten === 'Đóng sớm').length, 1);
  luu(id, 'DONG'); eq(w.lich23().han.filter((h) => h.ten === 'Đóng sớm').length, 0);
});

console.log(`\n${passed} bài đạt`);
