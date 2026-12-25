// Test Pha 18 (người làm) — Chế độ nước rút trước kỳ thi: kỳ thi, bản đồ chương, bài hôm nay, đề thi thử hằng tuần,
// nhiệm vụ tăng cường, huy hiệu Về đích, phần thầy. node tests/pha18.test.js
// Dữ liệu tự soạn (kho giả tests/fixtures/kho-gia.js), không có PIN hay nội dung đề thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 12).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const payload = (tok) => JSON.parse(b64(tok.split('.')[0]));
const DAY = 86400e3, MIN = 60e3;
const pad = (n) => String(n).padStart(2, '0');
const col = (name) => K.HEADER.indexOf(name);

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; });

/** Kho lớp 12: 3 chương (I: 2 bài, II: 2 bài, III: 1 bài); tn/ds/tl câu mỗi phần. Lớp 11: vài câu. */
function khoRows(tn, ds, tl) {
  const rows = [];
  const cho = (i) => ({ ch: i % 3, bai: i % 3 === 2 ? 0 : Math.floor(i / 3) % 2 });
  for (let i = 0; i < tn; i++) rows.push(K.row(Object.assign({ phan: 1, cau: i + 1, dapAn: 'ABCD'[i % 4], nguon: 'Nguồn NR' }, cho(i))));
  for (let i = 0; i < ds; i++) rows.push(K.row(Object.assign({ phan: 2, cau: i + 1, dapAn: 'a) Đúng b) Sai c) Đúng d) Sai', nguon: 'Nguồn NR' }, cho(i))));
  for (let i = 0; i < tl; i++) rows.push(K.row(Object.assign({ phan: 3, cau: i + 1, dapAn: '1,5', nguon: 'Nguồn NR' }, cho(i))));
  rows.push(K.row({ lop: 11, phan: 1, cau: 1, dapAn: 'B', nguon: 'Nguồn D' }));
  return rows;
}

function world(o = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  const login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  login();
  w.gv = (a, b) => { login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  w.set = (s) => ok(w.gv('adminSaveSettings', { settings: s }));
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: o.nv ? 'CO' : 'KHONG' });
  ok(w.gv('adminDeleteExam', { examId: 'DEMAU' }));
  const k = K.install(g, { rows: khoRows(o.tn == null ? 90 : o.tn, o.ds == null ? 20 : o.ds, o.tl == null ? 30 : o.tl), missingImages: 0 });
  w.set({ CHO_LUYEN_TAP: 'CO' });
  let r;
  do { r = ok(w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  w.byMa = Object.fromEntries(k.rows.map((x) => [x[0], x]));
  w.right = (ma) => {
    const x = w.byMa[ma], d = String(x[col('Đáp án')]);
    if (/Phần I –/.test(x[col('Dạng câu hỏi')])) return d.trim();
    if (/Phần II –/.test(x[col('Dạng câu hỏi')])) return g.bankTF_(d).replace(/Đ/g, 'D').split('');
    return d;
  };
  w.wrong = (ma) => { const a = w.right(ma); if (Array.isArray(a)) return a.map((v) => (v === 'D' ? 'S' : 'D')); return /^[ABCD]$/.test(a) ? (a === 'A' ? 'B' : 'A') : '99999'; };
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.hs = (hoTen, lop) => { const id = ok(w.gv('adminSaveStudent', { student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; return w.relog({ id }); };
  w.a = w.relog({ id: 'HS0001' });
  w.call = (a, b, h) => {
    clearCache(g);
    const u = h || w.a;
    let r = g.call(a, Object.assign({ token: u.tok }, b || {}));
    if (!r.ok && /^AUTH/.test(r.error)) { w.relog(u); r = g.call(a, Object.assign({ token: u.tok }, b || {})); } // tua nhiều ngày: phiên hết hạn
    return r;
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((x) => Object.fromEntries(d[0].map((hd, i) => [hd, x[i]])));
  };
  w.now = () => g.Date.now();
  /** dd/MM/yyyy của hôm nay + n ngày (giờ VN) */
  w.ngay = (n) => { const d = new Date(w.now() + n * DAY + 7 * 3600e3); return pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); };
  w.ky = (n, x = {}) => ok(w.gv('adminKyThi', { op: 'luu', ky: Object.assign({ ten: 'Thi tốt nghiệp thử', ngay: w.ngay(n), lop: '12', soNgay: '' }, x) }));
  w.me = (h) => ok(w.call('xpMe', {}, h));
  w.nr = (h) => ok(w.call('nuocRut', {}, h));
  /** Làm đề thi thử: fn(maKho, i) → câu trả lời; tua phút. */
  w.thiThu = (h, fn, phut = 30) => {
    const s = ok(w.call('thiThuStart', {}, h));
    const q = payload(s.attemptToken).qids;
    const ans = {}; q.forEach((m, i) => { const v = (fn || w.right)(m, i); if (v != null) ans[i + 1] = v; });
    g._tua(phut * MIN);
    return { s, qids: q, res: ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h)) };
  };
  w.nhanh = (h, bai, fn) => {
    const s = ok(w.call('practiceStart', { kieu: 'NHANH', bai: [bai] }, h));
    const q = payload(s.attemptToken).qids;
    const ans = {}; q.forEach((m, i) => { ans[i + 1] = (fn || w.right)(m, i); });
    g._tua(5 * MIN);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h));
  };
  /** Ghi thẳng bộ đếm chương (Pha 14) của em: { ten: [tỉ lệ %, số câu] }. */
  w.chuong = (h, m) => {
    const row = g.xpRowOf_(h.id, true);
    const hh = g.hhParse_(row && row.huyHieu);
    hh.tl = g.dayOf_(w.now());
    Object.keys(m).forEach((k) => { hh.ch[k] = { d: 0, n: m[k][1], vd: 0, g: Array(m[k][1]).fill(m[k][0]), l: '12' }; });
    g.withLock_(() => g.hhGhi_(h.id, g.xpRowOf_(h.id, true), hh));
    clearCache(g);
  };
  w.tt = (sid) => w.table('ThanhTich').find((x) => x['Mã HS'] === sid) || {};
  w.nrJson = (sid) => JSON.parse(w.tt(sid)['Nước rút (JSON)'] || '{}');
  w.hh = (sid) => JSON.parse(w.tt(sid)['Huy hiệu (JSON)'] || '{}');
  // 09:00 thứ Ba giờ VN (để tuần có đủ ngày)
  const vn = new Date(w.now() + 7 * 3600e3);
  const toTue = ((2 - vn.getUTCDay()) + 7) % 7 || 7;
  g._tua(toTue * DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()) + 9 * 3600e3);
  clearCache(g);
  return w;
}

console.log('Pha 18 — Nước rút trước kỳ thi (máy chủ):');

t('Cấu hình: phiên bản hiện hành, features "nuocRut", trang KyThi / ThiThu, cột nuocRut, 4 cài đặt sửa được, kiểm tra giá trị', () => {
  const w = world({ tn: 0, ds: 0, tl: 0 });
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('nuocRut'));
  assert.strictEqual(p.version, require('./version').APP_VERSION);
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-3)[0], 'Nước rút (JSON)');
  assert.deepStrictEqual(w.g._sheets.KyThi._data()[0], ['Mã', 'Tên kỳ thi', 'Ngày thi', 'Lớp / khối áp dụng', 'Số ngày nước rút', 'Bật', 'Tạo lúc']);
  assert.strictEqual(w.g._sheets.ThiThu._data()[0][0], 'Mã đề');
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.deepStrictEqual([cd.CHO_NUOC_RUT, cd.NUOC_RUT_SO_NGAY, cd.THI_THU_SO_PHUT, cd.THI_THU_CHUONG], ['CO', '30', '50', '']);
  const s = ok(w.gv('adminGetSettings')).map((x) => x.khoa);
  ['CHO_NUOC_RUT', 'NUOC_RUT_SO_NGAY', 'THI_THU_SO_PHUT', 'THI_THU_CHUONG'].forEach((k) => assert.ok(s.includes(k), k));
  assert.match(err(w.gv('adminSaveSettings', { settings: { NUOC_RUT_SO_NGAY: '2' } })), /Số ngày nước rút/);
  assert.match(err(w.gv('adminSaveSettings', { settings: { THI_THU_SO_PHUT: '95' } })), /Thời gian đề thi thử/);
  // khai kỳ: kiểm tra dữ liệu
  assert.match(err(w.gv('adminKyThi', { op: 'luu', ky: { ten: '', ngay: w.ngay(10), lop: '12' } })), /Tên kỳ thi/);
  assert.match(err(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'A', ngay: '31/02/2027', lop: '12' } })), /Ngày thi/);
  assert.match(err(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'A', ngay: w.ngay(10), lop: '' } })), /lớp hoặc khối/);
  assert.match(err(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'A', ngay: w.ngay(10), lop: 'CLB' } })), /bắt đầu bằng khối/);
  assert.match(err(w.gv('adminKyThi', { op: 'luu', ky: { ten: 'A', ngay: w.ngay(10), lop: '12', soNgay: '200' } })), /Số ngày nước rút/);
  assert.match(err(w.call('adminKyThi', { op: 'ds' })), /./, 'học sinh không gọi được');
});

t('TC-18.1 kỳ thi: 31 ngày chưa bật, 30 ngày bật; ngày thi, ngày sau có thẻ, ngày sau nữa tắt; lớp không áp; kỳ gần nhất; số ngày riêng; công tắc', () => {
  const w = world();
  assert.strictEqual(w.me().nr, undefined, 'chưa khai kỳ');
  w.ky(31);
  assert.strictEqual(w.me().nr, undefined, 'còn 31 ngày');
  w.g._tua(DAY);
  let nr = w.me().nr;
  assert.strictEqual(nr.conNgay, 30);
  assert.strictEqual(nr.kyThi.ten, 'Thi tốt nghiệp thử');
  assert.ok(nr.baiHomNay && nr.baiHomNay.bai, 'có bài hôm nay');
  // lớp 11 không có
  const b = w.hs('Bạn Lớp Mười Một', '11A1');
  assert.strictEqual(w.me(b).nr, undefined);
  // kỳ gần hơn cho riêng 12A1, số ngày riêng 14
  w.ky(10, { ten: 'Thi giữa kỳ', lop: '12A1', soNgay: '14' });
  assert.strictEqual(w.me().nr.kyThi.ten, 'Thi giữa kỳ');
  const c = w.hs('Bạn 12A2', '12A2');
  assert.strictEqual(w.me(c).nr.kyThi.ten, 'Thi tốt nghiệp thử', '12A2 không áp kỳ giữa kỳ');
  w.ky(20, { ten: 'Kỳ 14 ngày', lop: '12A2', soNgay: '14' });
  assert.strictEqual(w.me(c).nr.kyThi.ten, 'Thi tốt nghiệp thử', 'kỳ còn 20 ngày, chỉ 14 ngày nước rút: chưa bật');
  // công tắc
  w.set({ CHO_NUOC_RUT: 'KHONG' });
  assert.strictEqual(w.me().nr, undefined);
  assert.match(err(w.call('nuocRut')), /nước rút đang tắt/);
  w.set({ CHO_NUOC_RUT: 'CO', CHO_THANH_TICH: 'KHONG' });
  assert.strictEqual(w.me().nr, undefined);
  w.set({ CHO_THANH_TICH: 'CO' });
  // tắt kỳ giữa kỳ → về kỳ tốt nghiệp
  const gk = ok(w.gv('adminKyThi', {})).ds.find((k) => k.ten === 'Thi giữa kỳ');
  ok(w.gv('adminKyThi', { op: 'luu', ky: { id: gk.id, ten: gk.ten, ngay: gk.ngay, lop: gk.lop, soNgay: '14', bat: false } }));
  assert.strictEqual(w.me().nr.kyThi.ten, 'Thi tốt nghiệp thử');
  // ngày thi, ngày sau, ngày sau nữa
  w.g._tua(30 * DAY);
  nr = w.me().nr;
  assert.strictEqual(nr.conNgay, 0); assert.strictEqual(nr.homThi, 1);
  w.g._tua(DAY);
  nr = w.me().nr;
  assert.strictEqual(nr.sauThi, 1); assert.ok(nr.tongKet, 'tổng kết');
  w.g._tua(DAY);
  assert.strictEqual(w.me().nr, undefined, 'hai ngày sau kỳ thi: tắt');
});

t('TC-18.2 bản đồ chương: đỏ dưới 50%, xám chưa đủ 10 câu, vàng 50–69% (69,5 vẫn vàng), xanh từ 70%; ▲▼ so 7 ngày trước', () => {
  const w = world();
  w.ky(30);
  w.chuong(w.a, { 'Vật lí nhiệt': [40, 20], 'Khí lí tưởng': [69.5, 20], 'Từ trường': [90, 9] });
  let bd = w.nr().banDo;
  assert.deepStrictEqual(bd.map((c) => c.ten), ['Vật lí nhiệt', 'Khí lí tưởng', 'Từ trường'], 'theo thứ tự chương');
  assert.deepStrictEqual(bd.map((c) => c.mau), ['do', 'vang', 'xam']);
  assert.strictEqual(bd[2].thieu, 1);
  assert.strictEqual(bd[1].pct, 69);
  w.chuong(w.a, { 'Từ trường': [70, 10] });
  assert.strictEqual(w.nr().banDo[2].mau, 'xanh');
  // 7 ngày sau tỉ lệ đổi → mũi tên
  w.g._tua(7 * DAY);
  w.chuong(w.a, { 'Vật lí nhiệt': [46, 20], 'Khí lí tưởng': [60, 20] });
  bd = w.nr().banDo;
  assert.strictEqual(bd[0].xu, 6);
  assert.strictEqual(bd[1].xu, -9);
  assert.strictEqual(bd[2].xu, 0);
  // THI_THU_CHUONG lọc chương
  w.set({ THI_THU_CHUONG: 'Vật lí nhiệt, Từ trường' });
  assert.deepStrictEqual(w.nr().banDo.map((c) => c.ten), ['Vật lí nhiệt', 'Từ trường']);
});

t('TC-18.3 bài hôm nay: cố định trong ngày, đổi 1 lần; chương đỏ dày hơn, không lặp chương hai ngày liền; Sổ tay trước; 7 ngày cuối không có bài', () => {
  const w = world();
  w.ky(30);
  w.chuong(w.a, { 'Vật lí nhiệt': [30, 20], 'Khí lí tưởng': [90, 20], 'Từ trường': [90, 20] });
  const b1 = w.me().nr.baiHomNay;
  assert.strictEqual(b1.chuong, 'Vật lí nhiệt', 'chương đỏ trước');
  assert.deepStrictEqual(w.me().nr.baiHomNay, b1, 'cố định trong ngày');
  const d = ok(w.call('nuocRutDoiBai'));
  assert.notStrictEqual(d.baiHomNay.bai, b1.bai);
  assert.strictEqual(d.baiHomNay.chuong, 'Vật lí nhiệt', 'đổi sang bài khác cùng chương');
  assert.strictEqual(w.me().nr.doiDuoc, 0);
  assert.match(err(w.call('nuocRutDoiBai')), /đã đổi bài 1 lần/);
  // 14 ngày: đỏ ≥ 4 lần, không lặp chương hai ngày liền
  const ds = [w.me().nr.baiHomNay.chuong];
  for (let i = 1; i < 14; i++) { w.g._tua(DAY); ds.push(w.me().nr.baiHomNay.chuong); }
  for (let i = 1; i < ds.length; i++) assert.notStrictEqual(ds[i], ds[i - 1], 'lặp chương: ' + ds.join(', '));
  const n = ds.filter((x) => x === 'Vật lí nhiệt').length;
  assert.ok(n >= 4 && n <= 7, 'chương đỏ ' + n + ' lần / 14 ngày: ' + ds.join(', '));
  assert.ok(ds.includes('Khí lí tưởng') && ds.includes('Từ trường'), 'chương xanh vẫn quay lại');
  // lộ trình 7 ngày tới
  const l7 = w.nr().lich7;
  assert.strictEqual(l7.length, 7);
  assert.ok(l7.every((x) => x.loai === 'BAI' && x.bai));
  // chọn bài trong chương (hàm): Sổ tay đỏ/vàng nhiều nhất, rồi làm ít nhất, bài vừa ôn để sau
  const g = w.g;
  const c = { bai: { 'Bài 1': 5, 'Bài 2': 5, 'Bài 3': 5 } };
  assert.strictEqual(g.nrChonBai_(c, { nb: { 'Bài 2': 3, 'Bài 3': 1 }, lam: {} }, {}, '2027-06-10', ''), 'Bài 2');
  assert.strictEqual(g.nrChonBai_(c, { nb: {}, lam: { 'Bài 1': 9, 'Bài 2': 2, 'Bài 3': 5 } }, {}, '2027-06-10', ''), 'Bài 2');
  assert.strictEqual(g.nrChonBai_(c, { nb: { 'Bài 2': 3 }, lam: {} }, { '2027-06-08': ['X', 'Bài 2'] }, '2027-06-10', ''), 'Bài 1');
  // 7 ngày cuối
  w.g._tua((30 - 13 - 7) * DAY);
  const nr = w.me().nr;
  assert.strictEqual(nr.conNgay, 7);
  assert.strictEqual(nr.cuoi7, 1);
  assert.strictEqual(nr.baiHomNay, undefined);
  assert.match(err(w.call('nuocRutDoiBai')), /không có bài ôn/);
  assert.ok(w.nr().lich7.every((x) => x.loai !== 'BAI'));
});

t('TC-18.4 ghép thi thử: 18/4/6, cả khối cùng đề, tuần sau không lặp câu, gọi lại không thêm dòng; kho thiếu ghi rõ; dưới 3 ngày không ghép', () => {
  const w = world();
  w.ky(30);
  const tt = w.me().nr.thiThu;
  assert.ok(tt && /^TT-\d{4}-\d{2}-\d{2}-12$/.test(tt.id), JSON.stringify(tt));
  assert.strictEqual(tt.soCau, 28); assert.deepStrictEqual(tt.thieu, {});
  const rows = w.g.nrTTRows_(true);
  assert.strictEqual(rows.length, 1);
  assert.deepStrictEqual([rows[0].qids.TN.length, rows[0].qids.DS.length, rows[0].qids.TL.length], [18, 4, 6]);
  // các chương đều có câu (rải theo số câu của chương)
  const chOf = (m) => w.byMa[m][col('Chương')];
  assert.strictEqual(new Set(rows[0].qids.TN.map(chOf)).size, 3);
  // bạn cùng khối khác lớp: cùng đề; gọi ghép lại không thêm dòng
  const b = w.hs('Bạn 12A3', '12A3');
  assert.strictEqual(w.me(b).nr.thiThu.id, tt.id);
  w.g.nrGhep_(w.g.nrKyDs_()[0], 12, rows[0].tuan, w.now());
  assert.strictEqual(w.g.nrTTRows_(true).length, 1);
  // tuần sau: đề mới, không lặp
  w.g._tua(7 * DAY);
  const tt2 = w.me().nr.thiThu;
  assert.notStrictEqual(tt2.id, tt.id);
  const r2 = w.g.nrTTRows_(true);
  const a = new Set(w.g.nrQidsTT_(r2[0]));
  assert.ok(w.g.nrQidsTT_(r2[1]).every((m) => !a.has(m)), 'không lặp câu tuần trước');
  // chọn câu: bỏ câu đã dùng (kể cả câu đang trong đề thi mở — cùng cơ chế loại trừ)
  const chs = w.g.nrChuongDs_(12);
  const dung = {}; w.g.nrQidsTT_(r2[0]).forEach((m) => { dung[m] = 1; });
  const q = w.g.nrChonCau_(chs, dung, { TN: 18, DS: 4, TL: 6 });
  assert.ok(q.TN.concat(q.DS, q.TL).every((m) => !a.has(m)));
  // kho thiếu: 10 TN, 2 DS, 6 TL
  const x = world({ tn: 10, ds: 2, tl: 6 });
  x.ky(30);
  const t3 = x.me().nr.thiThu;
  assert.deepStrictEqual(t3.thieu, { TN: 8, DS: 2 });
  assert.strictEqual(t3.soCau, 18);
  const s = ok(x.call('thiThuStart'));
  assert.ok(s.thongBao.some((m) => /Phần I: 10\/18 câu \(kho chưa đủ\)/.test(m)), s.thongBao.join(' | '));
  // còn dưới 3 ngày: không ghép đề mới
  const y = world();
  y.ky(2);
  const n2 = y.me().nr;
  assert.strictEqual(n2.thiThu, undefined);
  assert.strictEqual(y.g.nrTTRows_(true).length, 0);
  assert.match(err(y.call('thiThuStart')), /chưa có đề thi thử/);
});

t('TC-18.5 làm thi thử: Kiểu THI_THU, Mã đề TT-…; lượt đầu tính, lượt sau "luyện lại"; 3 phần cộng đủ điểm; 3 bài mất điểm; so tuần trước; XP như đề luyện', () => {
  const w = world();
  w.ky(30);
  assert.match(err(w.call('practiceStart', { kieu: 'THI_THU' })), /không hợp lệ/);
  const r1 = w.thiThu(w.a, (m, i) => (i < 9 ? w.wrong(m) : w.right(m)));
  const tt = r1.res.thiThu;
  assert.strictEqual(r1.s.durationSec, 50 * 60);
  assert.strictEqual(r1.s.questions.length, 28);
  assert.strictEqual(tt.lanDau, true); assert.strictEqual(tt.so, 1); assert.strictEqual(tt.truoc, null);
  const p = tt.phan;
  assert.ok(Math.abs(p.I[0] + p.II[0] + p.III[0] - r1.res.diem) < 0.02, JSON.stringify(p) + ' ≠ ' + r1.res.diem);
  assert.ok(Math.abs(p.I[1] + p.II[1] + p.III[1] - 10) < 0.02);
  assert.strictEqual(p.I[0], round(p.I[1] - 9 * p.I[1] / 18));
  assert.ok(tt.baiMat.length >= 1 && tt.baiMat.length <= 3);
  assert.ok(tt.baiMat.every((b) => b.bai && b.chuong && b.mat > 0));
  const row = w.table('KetQuaLuyenTap').slice(-1)[0];
  assert.strictEqual(row['Kiểu'], 'THI_THU');
  assert.strictEqual(row['Mã đề'], tt.id);
  assert.ok(r1.res.xp.cong.some((c) => c.ma === 'LUYEN' && c.xp === 10), 'XP như đề luyện tập');
  // lượt sau
  const s2 = ok(w.call('thiThuStart'));
  assert.strictEqual(s2.thiThu.lanDau, false);
  assert.ok(s2.thongBao.some((m) => /Lượt luyện lại/.test(m)));
  const r2 = w.thiThu(w.a);
  assert.strictEqual(r2.res.thiThu.lanDau, false);
  assert.strictEqual(w.me().nr.thiThu.diem, r1.res.diem, 'đường tiến bộ dùng lượt đầu');
  // tuần sau: so với tuần trước
  w.g._tua(7 * DAY);
  const r3 = w.thiThu(w.a);
  assert.strictEqual(r3.res.thiThu.so, 2);
  assert.strictEqual(r3.res.thiThu.truoc, r1.res.diem);
  const tb = w.nr().tienBo;
  assert.strictEqual(tb.soDe, 2);
  assert.strictEqual(tb.hienTai, Math.round((r1.res.diem + 10) / 2 * 100) / 100);
  assert.ok(tb.ds[0].phan && tb.ds[0].ngay);
});
function round(x) { return Math.round(x * 100) / 100; }

t('TC-18.6 nhiệm vụ: A thi thử, B ôn bài hôm nay, C như cũ; +25 khi xong hết; đề nhanh bài khác không tính; 7 ngày cuối; ngày trước kỳ thi không giao', () => {
  const w = world({ nv: true });
  w.ky(30);
  const me = w.me();
  const nv = me.nv;
  assert.strictEqual(nv.nr, 1);
  assert.strictEqual(nv.luat.NV_DU, 25);
  assert.deepStrictEqual(nv.ds.map((x) => x.ma).slice(0, 2), ['THI_THU', 'ON_BAI']);
  assert.strictEqual(nv.ds[1].goi.bai, me.nr.baiHomNay.bai);
  // đề nhanh bài khác: không tính
  const khac = w.g.nrChuongDs_(12).map((c) => Object.keys(c.bai)).flat().find((b) => b !== me.nr.baiHomNay.bai);
  const x1 = w.nhanh(w.a, khac);
  assert.ok(!(x1.xp.nv && x1.xp.nv.moiXong.includes('ON_BAI')));
  const x2 = w.nhanh(w.a, me.nr.baiHomNay.bai);
  assert.deepStrictEqual(x2.xp.nv.moiXong, ['ON_BAI']);
  assert.ok(x2.xp.cong.some((c) => c.ma === 'NV_DU' && c.xp === 25), 'xong việc ngắn là +25, không cần đề thi thử: ' + JSON.stringify(x2.xp.cong));
  const r = w.thiThu(w.a).res;
  assert.ok(r.xp.nv.moiXong.includes('THI_THU'));
  assert.deepStrictEqual(x2.xp.nv.luat, { NV: 10, NV_DU: 25 }, 'trang kết quả ghi đúng thưởng nước rút');
  const ds = w.me().nv.ds;
  assert.strictEqual(ds.length, 2, 'em chưa có câu sai nên không có việc C');
  assert.ok(r.xp.cong.some((c) => c.ma === 'NV' && c.xp === 10) && !r.xp.cong.some((c) => c.ma === 'NV_DU'), 'đề thi thử vẫn +10, không +25 lần nữa: ' + JSON.stringify(r.xp.cong));
  assert.ok(w.table('NhatKyXP').some((l) => l['Loại'] === 'NV_DU' && +l.XP === 25));
  // hôm sau: thi thử tuần đã làm → A là ôn bài (không có đề thầy), B là Sổ tay / câu sai
  w.g._tua(DAY);
  const n2 = w.me().nv;
  assert.strictEqual(n2.ds[0].ma, 'ON_BAI');
  assert.ok(!n2.ds.some((x) => x.ma === 'THI_THU'));
  // 7 ngày cuối (sang tuần mới có đề mới): A thi thử, không có C
  w.g._tua((30 - 1 - 7) * DAY);
  const n3 = w.me();
  assert.strictEqual(n3.nr.conNgay, 7);
  assert.ok(n3.nv.ds.every((x) => x.nh !== 'C'), JSON.stringify(n3.nv.ds));
  assert.ok(!n3.nv.ds.some((x) => x.ma === 'ON_BAI'));
  // ngày trước kỳ thi, ngày thi: không giao
  w.g._tua(6 * DAY);
  assert.strictEqual(w.me().nr.conNgay, 1);
  assert.strictEqual(w.me().nv.ds.length, 0);
  // ngoài nước rút: nhiệm vụ thường (+15)
  const b = w.hs('Bạn Lớp Mười Một', '11A1');
  assert.strictEqual(w.me(b).nv.luat.NV_DU, 15);
  assert.ok(!w.me(b).nv.nr);
});

t('TC-18.7 huy hiệu Về đích: Khởi động, Lên một bậc, Bốn tuần bền bỉ, Lấp hổng, Mười bốn ngày, Về đích; không cộng XP', () => {
  const w = world();
  w.ky(30);
  w.chuong(w.a, { 'Vật lí nhiệt': [30, 20], 'Khí lí tưởng': [90, 20], 'Từ trường': [90, 20] });
  w.me();
  assert.strictEqual(w.nrJson(w.a.id).mau0['Vật lí nhiệt'], 'do');
  const r1 = w.thiThu(w.a, (m, i) => (i < 10 ? w.wrong(m) : w.right(m)));
  assert.ok(r1.res.xp.huyHieu && r1.res.xp.huyHieu.moi.some((x) => x.id === 'nr1'), 'Khởi động');
  assert.ok(!r1.res.xp.cong.some((c) => /HH|HUY/.test(c.ma)));
  w.g._tua(7 * DAY);
  const r2 = w.thiThu(w.a);
  assert.ok(r2.res.xp.huyHieu.moi.some((x) => x.id === 'nrUp'), 'Lên một bậc');
  w.g._tua(7 * DAY); w.thiThu(w.a);
  w.g._tua(7 * DAY);
  const r4 = w.thiThu(w.a, (m, i) => (i < 2 ? w.wrong(m) : w.right(m)));
  assert.ok(r4.res.xp.huyHieu.moi.some((x) => x.id === 'nr4'), 'Bốn tuần');
  // Lấp hổng: chương đỏ lúc bắt đầu nay xanh
  w.chuong(w.a, { 'Vật lí nhiệt': [80, 20] });
  const me = w.me();
  assert.ok(me.nr.huyHieuMoi.some((x) => x.id === 'nrLap'));
  assert.ok(w.hh(w.a.id).co.nrLap);
  // Mười bốn ngày: bộ đếm nrNv tăng khi xong hết nhiệm vụ một ngày nước rút
  const g = w.g, row = g.xpRowOf_(w.a.id, true), s = g.xpState_(row, w.now());
  s.nv = { ngay: g.dayOf_(w.now()), ds: [], alt: {}, doi: 0, du: 0, lich: {}, nr: 1 };
  s.hh.dem.nrNv = 13;
  g.hhXet_(g.findStudent_(w.a.id), s, { now: w.now(), row, nvRes: { moiXong: ['ON_BAI'], duMoi: true }, tinhLai: false });
  assert.ok(s.hh.co.nr14, 'Mười bốn ngày nước rút');
  // Về đích: tới ngày thi, đã làm mọi đề thi thử
  w.g._tua((30 - 21) * DAY);
  const nr = w.me().nr;
  assert.strictEqual(nr.conNgay, 0);
  assert.ok(nr.huyHieuMoi && nr.huyHieuMoi.some((x) => x.id === 'nrDich'), JSON.stringify(nr));
  const vd = w.nr().veDich;
  assert.strictEqual(vd.length, 6);
  assert.ok(vd.find((x) => x.id === 'nrDich').co);
  assert.ok(!w.table('NhatKyXP').some((l) => /nr|HH/.test(l['Loại'])), 'huy hiệu không cộng XP');
});

t('TC-18.8 thầy: danh sách kỳ + cảnh báo kho; Nước rút theo lớp (điểm từng em, tụt 2 tuần, chương yếu); xem đề; bỏ câu trước khi có bài, sau thì không', () => {
  const w = world({ tn: 60, ds: 12, tl: 20 });
  w.ky(30);
  const ds = ok(w.gv('adminKyThi', {}));
  assert.strictEqual(ds.ds.length, 1);
  const k = ds.ds[0];
  assert.strictEqual(k.trangThai, 'NUOC_RUT');
  const cb = k.canhBao[0];
  assert.strictEqual(cb.khoi, 12);
  assert.deepStrictEqual(cb.kho, { TN: 60, DS: 12, TL: 20 });
  assert.ok(cb.deCan >= 4, 'cần đề cho các tuần còn lại: ' + cb.deCan);
  assert.ok(cb.thieu.some((x) => x.phan === 'Phần I' && x.deDu === 3), JSON.stringify(cb.thieu));
  // xem đề, bỏ câu
  w.me();
  const xem = ok(w.gv('adminThiThuXem', {}));
  assert.strictEqual(xem.de.cau.length, 28);
  assert.ok(xem.de.boDuoc);
  assert.ok(xem.de.cau.every((c) => c.chuong && c.noiDung));
  const ma = xem.de.cau[0].ma;
  const bo = ok(w.gv('adminThiThuBoCau', { id: xem.de.id, ma }));
  assert.ok(bo.thay && bo.thay !== ma);
  const sau = ok(w.gv('adminThiThuXem', { id: xem.de.id }));
  assert.ok(!sau.de.cau.some((c) => c.ma === ma));
  assert.strictEqual(sau.de.cau.length, 28);
  assert.match(err(w.call('adminThiThuBoCau', { id: xem.de.id, ma: bo.thay })), /./, 'học sinh không gọi được');
  // ba em: một em tụt 2 tuần liền, một em chưa làm
  const b = w.hs('Bạn Tụt', '12A1'), c = w.hs('Bạn Chưa Làm', '12A1');
  w.thiThu(w.a); w.thiThu(b, (m, i) => (i < 4 ? w.wrong(m) : w.right(m)));
  assert.match(err(w.gv('adminThiThuBoCau', { id: xem.de.id, ma: sau.de.cau[1].ma })), /Đã có em làm/);
  w.g._tua(7 * DAY); w.thiThu(w.a); w.thiThu(b, (m, i) => (i < 10 ? w.wrong(m) : w.right(m))); w.thiThu(c);
  w.g._tua(7 * DAY); w.thiThu(w.a); w.thiThu(b, (m, i) => (i < 16 ? w.wrong(m) : w.right(m)));
  w.chuong(w.a, { 'Từ trường': [30, 20] });
  const lop = ok(w.gv('adminNuocRut', { lop: '12A1' }));
  assert.strictEqual(lop.ky.ten, 'Thi tốt nghiệp thử');
  assert.strictEqual(lop.deTuan.length, 3);
  assert.strictEqual(lop.deNay.soLam, 2);
  assert.strictEqual(lop.siSo, 3 + 0, 'sĩ số 12A1 (HS0001 + 2 em mới)');
  const hb = lop.hocSinh.find((x) => x.id === b.id), hc = lop.hocSinh.find((x) => x.id === c.id);
  assert.strictEqual(hb.tut2, true);
  assert.strictEqual(hc.chuaLam, true);
  assert.deepStrictEqual(hc.diem, [null, 10, null]);
  assert.strictEqual(lop.hocSinh.find((x) => x.id === w.a.id).diem.length, 3);
  assert.ok(lop.chuongYeu.length >= 1 && lop.chuongYeu[0].tb <= lop.chuongYeu[lop.chuongYeu.length - 1].tb);
  assert.ok(lop.chuongYeu.every((c) => c.soEm === lop.siSo && c.doEm <= c.soEm && c.coDuLieu <= c.soEm), JSON.stringify(lop.chuongYeu));
  assert.ok(lop.lopDs.some((x) => x.lop === '12A1' && x.ky));
  assert.match(err(w.call('adminNuocRut', { lop: '12A1' })), /./, 'học sinh không xem được điểm bạn');
  // lớp chưa tới nước rút: báo kỳ sắp tới
  w.ky(80, { ten: 'Kỳ xa', lop: '11' });
  w.hs('Bạn Lớp 11', '11A2');
  const l11 = ok(w.gv('adminNuocRut', { lop: '11A2' }));
  assert.strictEqual(l11.ky, undefined);
  assert.strictEqual(l11.sapToi.ten, 'Kỳ xa');
});

t('TC-18.9 nộp bài thường không đọc thêm trang KyThi / ThiThu; chưa khai kỳ thì không ghi cột nuocRut; trang tính cũ (thiếu KyThi, ThiThu, cột nuocRut) vẫn chạy', () => {
  const w = world({ nv: true });
  w.me(); // nhiệm vụ hôm nay đã chốt
  const s = ok(w.call('practiceStart', { kieu: 'TU_TAO', so: { TN: 5 }, phut: 10 }));
  const q = payload(s.attemptToken).qids;
  const ans = {}; q.forEach((m, i) => { ans[i + 1] = w.right(m); });
  w.g._tua(4 * MIN);
  clearCache(w.g); w.g._resetStats();
  ok(w.g.call('submitExam', { token: w.a.tok, attemptToken: s.attemptToken, answers: ans }));
  const reads = Object.keys(w.g._stats.reads);
  assert.ok(!reads.includes('KyThi') && !reads.includes('ThiThu'), reads.join(','));
  assert.strictEqual(w.tt(w.a.id)['Nước rút (JSON)'] || '', '');
  // trang tính cũ
  const x = world();
  delete x.g._sheets.KyThi; delete x.g._sheets.ThiThu;
  { const d = x.g._sheets.ThanhTich._data(), cot = d[0].indexOf('Nước rút (JSON)'); d.forEach((r) => r.splice(cot)); }
  clearCache(x.g);
  assert.strictEqual(x.me().nr, undefined);
  x.ky(30);
  const nr = x.me().nr;
  assert.ok(nr && nr.thiThu, 'tự tạo trang khi ghi lần đầu');
  assert.strictEqual(x.g._sheets.ThanhTich._data()[0].slice(-3)[0], 'Nước rút (JSON)');
  const k = x.g.kiemTraSauTrienKhai();
  assert.strictEqual(k.loi, 0, k.dong.join('\n'));
});

/* ---------- Hồi quy sau soát code (docs/bao-cao/pha-18-soat-code.md) ---------- */
/** Giả khóa bận: `n` lần xin khóa đầu tiên hết giờ. Trả mảng thời gian chờ. */
function khoaBan(w, n, fn) {
  const LS = w.g.LockService, o = LS.getScriptLock, cho = [];
  LS.getScriptLock = () => { const l = o(); return { waitLock: (ms) => { cho.push(ms); if (n-- > 0) throw new Error('Lock timeout'); return l.waitLock(ms); }, releaseLock: () => l.releaseLock() }; };
  try { fn(); } finally { LS.getScriptLock = o; }
  return cho;
}
const sua = (w, name, fn) => { const d = w.g._sheets[name]._data(); d.slice(1).forEach((r) => fn(r, (c) => d[0].indexOf(c))); w.g.bumpGen_(name); clearCache(w.g); };

t('G-1 hai kỳ cùng khối khác lớp dùng chung đề tuần; xóa kỳ rồi khai lại vẫn còn điểm', () => {
  const w = world();
  w.ky(25, { ten: 'Kỳ A1', lop: '12A1' }); w.ky(20, { ten: 'Kỳ A2', lop: '12A2' });
  const b = w.hs('Bạn A2', '12A2');
  w.me();
  const r = w.thiThu(b);
  assert.strictEqual(r.res.diem, 10);
  const nr = w.me(b).nr;
  assert.strictEqual(nr.thiThu.daLam, 1);
  assert.strictEqual(nr.diemHienTai, 10);
  assert.strictEqual(w.table('ThiThu').length, 1);
  const lop = ok(w.gv('adminNuocRut', { lop: '12A2' }));
  assert.deepStrictEqual(lop.hocSinh[0].diem, [10]);
  // xóa rồi khai lại
  const id = ok(w.gv('adminKyThi', {})).ds.find((k) => k.lop === '12A2').id;
  ok(w.gv('adminKyThi', { op: 'xoa', id }));
  w.ky(21, { ten: 'Kỳ A2 mới', lop: '12A2' });
  assert.strictEqual(w.me(b).nr.diemHienTai, 10);
  assert.strictEqual(w.me(b).nr.thiThu.daLam, 1);
});

t('G-1 kỳ khai sau: đề các tuần trước của kỳ khác mà em chưa làm thì không tính là còn thiếu', () => {
  const w = world();
  w.ky(29, { ten: 'Kỳ A1', lop: '12A1' });
  w.me(); w.g._tua(7 * DAY); w.me();
  const b = w.hs('Bạn A2', '12A2');
  w.ky(20, { ten: 'Kỳ A2', lop: '12A2' });
  const tb = w.nr(b).tienBo;
  assert.strictEqual(tb.ds.length, 1, JSON.stringify(tb.ds));
  assert.strictEqual(w.nr(w.a).tienBo.ds.length, 2);
});

t('G-2 kho hết câu: không ghi đề rỗng, không vào khóa lại; thêm câu giữa tuần thì ghép bù khi chưa ai nộp', () => {
  const w = world({ tn: 18, ds: 4, tl: 6 });
  w.ky(25);
  w.thiThu(w.a);
  w.g._tua(7 * DAY);
  const nr = w.me().nr;
  assert.strictEqual(w.table('ThiThu').length, 1, 'không có hàng 0 câu');
  assert.strictEqual(nr.thiThu.daLam, 1, 'về đề tuần trước');
  assert.deepStrictEqual(khoaBan(w, 0, () => w.me()), [], 'mở lại không vào khóa');
  const x = world({ tn: 40, ds: 8, tl: 12 });
  let dem = 0;
  sua(x, 'LuyenTap', (r, c) => { if (/^P?1$|TN/.test(String(r[c('Loại')])) && dem++ < 30) r[c('Bật')] = 'KHONG'; });
  x.ky(25);
  const a = x.me().nr.thiThu;
  assert.ok(a.thieu.TN > 0, JSON.stringify(a));
  sua(x, 'LuyenTap', (r, c) => { r[c('Bật')] = 'CO'; });
  const b = x.me().nr.thiThu;
  assert.strictEqual(b.soCau, 28); assert.deepStrictEqual(b.thieu, {});
  assert.strictEqual(new Set(x.g.nrQidsTT_(x.g.nrTTRows_(true)[0])).size, 28);
});

t('G-3 khóa bận lúc cả khối mở web: vẫn có thẻ Nước rút, không chốt bộ nhiệm vụ thường; lần sau đủ +25', () => {
  for (const n of [1, 2, 9]) {
    const w = world({ nv: true });
    w.ky(25);
    let m;
    const cho = khoaBan(w, n, () => { m = w.me(); });
    assert.ok(m.nr && m.nr.baiHomNay, 'thẻ vẫn hiện, n = ' + n);
    assert.ok(cho.every((ms) => ms === 5000), cho.join());
    const bai = m.nr.baiHomNay.bai;
    const m2 = w.me();
    assert.strictEqual(m2.nr.baiHomNay.bai, bai, 'bài hôm nay không đổi');
    assert.strictEqual(m2.nv.ds[0].ma, 'THI_THU');
    assert.strictEqual(w.g.nvParse_(w.g.xpRowOf_(w.a.id, true).nhiemVu).nr, 1);
  }
});

t('G-4 + thầy chốt 1: nộp trắng không phải lượt đầu (làm lại được), không mở huy hiệu, lời giải ẩn tới khi làm lại, không vào Sổ tay / câu sai', () => {
  const w = world({ nv: true });
  w.ky(25);
  const r = w.thiThu(w.a, () => null, 20).res;
  assert.strictEqual(r.thiThu.lanDau, false); assert.strictEqual(r.thiThu.chuaTinh, 1);
  assert.ok(r.items.every((x) => x.an && x.dapAn === undefined && !x.loiGiai && /chưa tính/.test(x.anNote)));
  const xem = ok(w.call('getResult', { resultId: r.id }) );
  assert.ok(xem.items.every((x) => x.dapAn === undefined), 'mở lại từ lịch sử vẫn ẩn');
  assert.ok(ok(w.gv('getResult', { resultId: r.id })).items.every((x) => x.dapAn !== undefined), 'thầy vẫn xem được');
  assert.strictEqual(w.g.wrongList_({ id: w.a.id }).length, 0);
  assert.strictEqual(w.g.nbCompute_({ id: w.a.id }).items.length, 0);
  let nr = w.me().nr;
  assert.strictEqual(nr.thiThu.daLam, 0); assert.strictEqual(nr.diemHienTai, null); assert.strictEqual(nr.soDe, 0);
  assert.match(ok(w.gv('adminNuocRut', { lop: '12A1' })).hocSinh.find((h) => h.id === w.a.id).ghiChu[0], /Chưa tính/);
  assert.ok(!(w.hh(w.a.id).co || {}).nr1);
  const r2 = w.thiThu(w.a).res;
  assert.strictEqual(r2.thiThu.lanDau, true);
  assert.ok(r2.items.every((x) => x.dapAn !== undefined));
  assert.ok(ok(w.call('getResult', { resultId: r.id })).items.every((x) => x.dapAn !== undefined), 'đã làm lại: bài cũ hiện lời giải');
  nr = w.me().nr;
  assert.strictEqual(nr.diemHienTai, 10);
  const co = w.hh(w.a.id).co;
  assert.ok(co.nr1 && !co.nrUp, JSON.stringify(co));
});

t('Thầy chốt 2: làm nghiêm túc nhưng đúng dưới 1/3 vẫn xong nhiệm vụ thi thử (không có XP luyện); hết 5 lượt luyện cũng xong', () => {
  const w = world({ nv: true });
  w.ky(25); w.me();
  const r = w.thiThu(w.a, (m, i) => (i < 24 ? w.wrong(m) : w.right(m)), 45).res;
  assert.strictEqual(r.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(r.thiThu.lanDau, true);
  assert.deepStrictEqual(Array.from(r.xp.nv.moiXong), ['THI_THU']);
  assert.ok(!r.xp.cong.some((c) => c.ma === 'LUYEN'), JSON.stringify(r.xp.cong));
  assert.ok(w.me().nv.ds.find((x) => x.ma === 'THI_THU').xong);
  // nộp trắng thì nhiệm vụ không xong
  const b = w.hs('Bạn Trắng', '12A1'); w.me(b);
  w.thiThu(b, () => null, 20);
  assert.ok(!w.me(b).nv.ds.find((x) => x.ma === 'THI_THU').xong);
});

t('Thầy chốt 3: Lấp hổng chỉ tính chương từng dưới 50%; chưa đủ 10 câu rồi lên xanh thì không', () => {
  const w = world();
  w.ky(28);
  w.chuong(w.a, { 'Từ trường': [90, 9] }); w.me();
  w.chuong(w.a, { 'Từ trường': [90, 12] }); w.me(); w.g._tua(DAY); w.me();
  assert.ok(!(w.hh(w.a.id).co || {}).nrLap, 'chưa đủ câu → xanh');
  // chưa đủ câu → đủ câu và dưới 50% → xanh
  w.chuong(w.a, { 'Khí lí tưởng': [30, 15] }); w.g._tua(DAY); w.me();
  w.chuong(w.a, { 'Khí lí tưởng': [80, 30] }); w.me();
  assert.ok(w.hh(w.a.id).co.nrLap);
});

t('Thầy chốt 4: câu đã ra dùng lại được năm học sau (từ 01/07), trong năm học thì không; câu thầy bỏ thì không bao giờ', () => {
  const w = world({ tn: 18, ds: 4, tl: 6 });
  const g = w.g, all = [].concat(...Array.from(g.nrChuongDs_(12), (c) => Array.from(c.rows, (x) => x.maKho)));
  const tt = [{ id: 'TT-2027-05-31-12', khoi: 12, tuan: '2027-05-31', qids: { TN: [all[0]], DS: [], TL: [] }, boCau: [all[1]] }];
  assert.deepStrictEqual(Object.keys(g.nrDaDung_(tt, 12, '', '2027-06-14')).sort(), [all[0], all[1]].sort());
  assert.deepStrictEqual(Object.keys(g.nrDaDung_(tt, 12, '', '2027-08-02')), [all[1]]);
  assert.deepStrictEqual([g.nrNamHoc_('2027-06-30'), g.nrNamHoc_('2027-07-01')], [2026, 2027]);
});

t('G-5 em có bài cũ nhưng chưa có bộ đếm chương: bản đồ tính từ bài cũ, không được Lấp hổng oan', () => {
  const w = world();
  const bai = w.g.nrChuongDs_(12)[2].goc && Object.keys(w.g.nrChuongDs_(12)[2].bai)[0];
  w.nhanh(w.a, bai); w.nhanh(w.a, bai);
  sua(w, 'ThanhTich', (r, c) => { r[c('Huy hiệu (JSON)')] = ''; });
  w.ky(25);
  const m = w.nr().banDo.find((x) => x.ten === 'Từ trường');
  assert.ok(m.n >= 10 && m.mau === 'xanh', JSON.stringify(m));
  assert.strictEqual(w.nrJson(w.a.id).mau0['Từ trường'], 'xanh');
  w.g._tua(DAY); w.nhanh(w.a, bai);
  assert.ok(!(w.hh(w.a.id).co || {}).nrLap); w.me();
  assert.ok(!(w.hh(w.a.id).co || {}).nrLap);
});

t('G-6 THI_THU_CHUONG: khối không có chương nào trong danh sách thì không giới hạn; tên chương có dấu phẩy', () => {
  const w = world();
  w.set({ THI_THU_CHUONG: 'Từ trường' });
  assert.deepStrictEqual(Array.from(w.g.nrChuongDs_(12), (c) => c.ten), ['Từ trường']);
  assert.deepStrictEqual(Array.from(w.g.nrChuongDs_(11), (c) => c.ten), ['Dòng điện, mạch điện']);
  w.set({ THI_THU_CHUONG: 'Chương I. Vật lí nhiệt; Dòng điện, mạch điện' });
  assert.deepStrictEqual(Array.from(w.g.nrChuongDs_(12), (c) => c.ten), ['Vật lí nhiệt']);
  assert.deepStrictEqual(Array.from(w.g.nrChuongDs_(11), (c) => c.ten), ['Dòng điện, mạch điện']);
});

t('G-7 đã có Lấp hổng thì mở lại trang chủ không vào khóa', () => {
  const w = world();
  w.ky(25);
  w.chuong(w.a, { 'Từ trường': [20, 20] }); w.me();
  w.chuong(w.a, { 'Từ trường': [90, 20] });
  assert.ok(w.me().nr.huyHieuMoi.some((h) => h.id === 'nrLap'));
  assert.deepStrictEqual(khoaBan(w, 0, () => w.me()), []);
});

t('G-8, G-11 rời trang và nộp muộn ghi vào Ghi chú, thầy thấy ở bảng lớp', () => {
  const w = world();
  w.ky(25);
  const s = ok(w.call('thiThuStart')), ans = {};
  payload(s.attemptToken).qids.forEach((m, i) => { ans[i + 1] = w.right(m); });
  w.g._tua(80 * MIN);
  ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans, roiTrang: { n: 3, s: 40 } }));
  const gc = ok(w.gv('adminNuocRut', { lop: '12A1' })).hocSinh.find((h) => h.id === w.a.id).ghiChu[0];
  assert.match(gc, /Nộp muộn/); assert.match(gc, /Rời trang 3 lần/);
});

t('G-9 hai lượt nộp chồng nhau: chỉ một lượt đầu, bộ đếm +1', () => {
  const w = world();
  w.ky(25);
  const s1 = ok(w.call('thiThuStart')), s2 = ok(w.call('thiThuStart'));
  const an = (s) => Object.fromEntries(payload(s.attemptToken).qids.map((m, i) => [i + 1, w.right(m)]));
  w.g._tua(30 * MIN);
  const vm = require('vm'), o = w.g.withLock_;
  let r2 = null;
  w.g.withLock_ = function (f, ms) { // lượt 2 nộp trọn vẹn đúng lúc lượt 1 sắp vào khóa
    if (!r2) { r2 = {}; const memo = vm.runInContext('MEMO_', w.g); r2 = w.g.call('submitExam', { token: w.a.tok, attemptToken: s2.attemptToken, answers: an(s2) }); w.g.__memo = memo; vm.runInContext('MEMO_ = __memo', w.g); }
    return o(f, ms);
  };
  const r1 = w.g.call('submitExam', { token: w.a.tok, attemptToken: s1.attemptToken, answers: an(s1) });
  w.g.withLock_ = o;
  assert.deepStrictEqual([ok(r2).thiThu.lanDau, ok(r1).thiThu.lanDau], [true, false]);
  assert.strictEqual(w.hh(w.a.id).dem.tt, 1);
});

t('G-10 thầy bỏ câu sau khi em bắt đầu: câu đó không chấm', () => {
  const w = world();
  w.ky(25);
  const s = ok(w.call('thiThuStart')), q = payload(s.attemptToken).qids;
  ok(w.gv('adminThiThuBoCau', { id: w.table('ThiThu')[0]['Mã đề'] || w.g.nrTTRows_(true)[0].id, ma: q[0] }));
  w.g._tua(30 * MIN);
  const r = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: Object.fromEntries(q.map((m, i) => [i + 1, i ? w.right(m) : w.wrong(m)])) }));
  assert.strictEqual(r.diem, 10); assert.strictEqual(r.tongCau, 27);
});

t('G-12 đề nhanh lấy câu của đề thi thử tuần sau cùng khi em chưa làm lượt đầu', () => {
  const w = world({ tn: 150, ds: 40, tl: 60 });
  w.ky(25); w.me();
  const de = new Set(w.g.nrQidsTT_(w.g.nrTTRows_(true)[0]));
  const bais = [].concat(...Array.from(w.g.nrChuongDs_(12), (c) => Object.keys(c.bai)));
  bais.forEach((b) => payload(ok(w.call('practiceStart', { kieu: 'NHANH', bai: [b] })).attemptToken).qids.forEach((m) => assert.ok(!de.has(m), b + ' ' + m)));
});

t('G-13 … G-17, G-19, G-20: mũi tên chỉ so 7–10 ngày; chương không ghi Bài; vào lần đầu sau ngày thi; số câu; tắt giữa ngày; "Khối 12"', () => {
  let w = world({ nv: true });
  w.ky(29); w.chuong(w.a, { 'Vật lí nhiệt': [30, 20] }); w.me();
  w.g._tua(19 * DAY); w.chuong(w.a, { 'Vật lí nhiệt': [60, 20] });
  assert.strictEqual(w.nr().banDo[0].xu, 0);
  w = world({ nv: true });
  sua(w, 'LuyenTap', (r, c) => { if (/nhiệt/i.test(r[c('Chương')])) r[c('Bài')] = ''; });
  w.ky(25); w.chuong(w.a, { 'Vật lí nhiệt': [10, 20], 'Khí lí tưởng': [90, 20], 'Từ trường': [90, 9] });
  const b = w.me().nr.baiHomNay;
  assert.strictEqual(b.chuong, 'Từ trường'); assert.strictEqual(b.n, 9);
  assert.deepStrictEqual(khoaBan(w, 0, () => w.me()), []);
  // tắt giữa ngày: về bộ nhiệm vụ thường
  w.set({ CHO_NUOC_RUT: 'KHONG' });
  const m = w.me();
  assert.ok(!m.nr && m.nv.ds.length && !m.nv.ds.some((x) => x.ma === 'THI_THU' || x.ma === 'ON_BAI'), JSON.stringify(m.nv.ds.map((x) => x.ma)));
  // lần đầu mở web sau ngày thi: không tổng kết số âm
  w = world(); w.ky(1); w.g._tua(2 * DAY);
  const s = w.me().nr;
  assert.strictEqual(s.sauThi, 1); assert.strictEqual(s.tongKet, undefined);
  w = world(); w.ky(25);
  ['Khối 12', 'lớp 12A1'].forEach((v) => { sua(w, 'KyThi', (r, c) => { r[c('Lớp / khối áp dụng')] = v; }); assert.ok(w.me().nr, v); });
});

t('Khách hàng: lý do "Chưa tính"; làm lại đề thi thử không đẩy bản đồ chương, không mở huy hiệu theo câu; tính lại huy hiệu cũng vậy; mở lại từ Đường tiến bộ', () => {
  const w = world({ nv: true }); w.ky(25); w.me();
  const ch = () => JSON.stringify(w.nr().banDo.map((c) => [c.ten, c.n, c.pct]));
  const r1 = w.thiThu(w.a, (m, i) => (i < 5 ? w.right(m) : null), 30).res;
  assert.strictEqual(r1.thiThu.thieu, 'IT_CAU');
  assert.strictEqual(ok(w.call('getResult', { resultId: r1.id })).thiThu.thieu, 'IT_CAU');
  const r2 = w.thiThu(w.a, w.right, 3).res;
  assert.strictEqual(r2.thiThu.thieu, 'IT_GIO');
  assert.strictEqual(ok(w.call('getResult', { resultId: r2.id })).thiThu.thieu, 'IT_GIO');
  const truoc = ch();
  const dau = w.thiThu(w.a, w.wrong, 30).res; // lượt đầu: vào bản đồ chương
  assert.strictEqual(dau.thiThu.lanDau, true);
  const sau = ch(); assert.notStrictEqual(sau, truoc);
  for (let i = 0; i < 3; i++) assert.strictEqual(w.thiThu(w.a, w.right, 30).res.thiThu.lanDau, false);
  assert.strictEqual(ch(), sau);
  const co = () => w.g.hhParse_(w.g.xpRowOf_('HS0001', true).huyHieu).co;
  assert.ok(!co().lien10, JSON.stringify(co()));
  const cu = w.g.hhBaiCu_(w.g.findStudent_('HS0001'), '').filter((b) => b.kieu === 'THI_THU' && b.serious);
  assert.deepStrictEqual(Array.from(cu, (b) => b.lapTT).slice(-4), [false, true, true, true]);
  assert.strictEqual(w.nr().tienBo.ds[0].kq, dau.id);
});

t('Khách hàng: ôn xong bài hôm nay thì thôi đổi bài', () => {
  const w = world({ nv: true }); w.ky(25);
  const b = w.me().nr; assert.strictEqual(b.doiDuoc, 1);
  w.nhanh(w.a, b.baiHomNay.bai);
  const m = w.me(); assert.ok(m.nv.ds.find((x) => x.ma === 'ON_BAI').xong);
  assert.strictEqual(m.nr.doiDuoc, 0); assert.strictEqual(m.nr.onXong, 1);
  assert.match(err(w.call('nuocRutDoiBai')), /ôn xong/);
});

console.log(passed + ' ca đạt' + (process.exitCode ? ', CÓ LỖI' : ''));
