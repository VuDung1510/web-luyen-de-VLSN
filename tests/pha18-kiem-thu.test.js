// Kiểm thử độc lập Pha 18 (vai KIỂM THỬ) — máy chủ: chế độ nước rút trước kỳ thi. node tests/pha18-kiem-thu.test.js
// Ca viết từ docs/spec/pha-18-nuoc-rut.md (Q1–Q9 + "Chốt thêm sau soát code"), không chép ca của pha18.test.js.
// Mã ca K-…; ca "GHI NHẬN" kiểm đúng mong đợi, gặp lỗi thì in ra KT-… nhưng không làm hỏng bộ test (chỉ khi GHI_NHAN=1; mặc định tính là trượt, vì KT-1…KT-6 đã sửa ở 1.19.3).
// Biến môi trường: ONLY=<chuỗi tên ca>; CODE_PATH=<Code.gs khác>; BASE_CODE=<Code.gs trước Pha 18> (mặc định lấy bằng git show 9702e3c).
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
    const s = String(e.stack || e).split('\n').slice(0, maLoi ? 6 : 14).join('\n    ');
    if (maLoi && process.env.GHI_NHAN) { ghiNhan.push(maLoi); console.log('  ! GHI NHẬN ' + maLoi + ' — ' + ten + '\n    ' + s); return; }
    truot++; process.exitCode = 1; console.error('  ✗ ' + ten + '\n    ' + s);
  }
}
/** Ca kiểm một lỗi đã tìm thấy: hết lỗi thì tự thành ✓. */
const tLoi = (ma, ten, fn) => t(ten, fn, ma);

const DAY = 86400e3, PHUT = 60e3, GIO = 3600e3;
const p2 = (n) => String(n).padStart(2, '0');
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const err = (r) => { assert.ok(!r.ok, 'lẽ ra phải báo lỗi'); return r.error; };
const cot = (n) => K.HEADER.indexOf(n);
const J = JSON.stringify;
const eq = assert.strictEqual;
const giai = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const CH = ['Vật lí nhiệt', 'Khí lí tưởng', 'Từ trường'];

let baseCode = process.env.BASE_CODE || '';
function codeCu() {
  if (!baseCode) {
    baseCode = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kt18-')), 'Code-cu.gs');
    fs.writeFileSync(baseCode, execFileSync('git', ['show', '9702e3c:apps-script/Code.gs'], { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }));
    process.on('exit', () => { try { fs.rmSync(path.dirname(baseCode), { recursive: true }); } catch (e) { /* bỏ qua */ } });
  }
  return baseCode;
}

/** Kho giả: mỗi phần tn/ds/tl câu, chương xoay vòng theo tỉ lệ `ti` (mặc định đều); lời giải riêng từng câu để dò lộ đáp án. */
function khoHang(o) {
  const out = [], ti = o.ti || [0, 1, 2];
  const them = (n, phan, dap, lop) => {
    for (let i = 0; i < n; i++) {
      const ch = lop === 11 ? 0 : ti[i % ti.length];
      out.push(K.row({ lop, phan, cau: i + 1, ch, bai: lop === 11 || ch === 2 ? 0 : Math.floor(i / ti.length) % 2, dapAn: dap(i), nguon: 'KT ' + lop,
        loiGiai: `DAUVET-${lop}-${phan}-${i}-HET` }));
    }
  };
  [[12, o.tn, o.ds, o.tl], [11, o.tn11 || 0, o.ds11 || 0, o.tl11 || 0]].forEach(([lop, a, b, c]) => {
    them(a, 1, (i) => 'ABCD'[(i * 7 + 2) % 4], lop);
    them(b, 2, (i) => (i % 2 ? 'a) Sai b) Sai c) Đúng d) Đúng' : 'a) Đúng b) Sai c) Đúng d) Sai'), lop);
    them(c, 3, (i) => String(i + 2), lop);
  });
  return out;
}

function the(o = {}) {
  o = Object.assign({ tn: 120, ds: 30, tl: 40 }, o);
  const g = createContext({ quiet: true, codePath: o.code || process.env.CODE_PATH || undefined });
  vm.runInContext(`(function(){ var RD = Date, off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__tua = function(ms){ off += ms; }; })()`, g);
  g.setup();
  const w = { g };
  const xoaDem = () => Object.keys(g._cache).forEach((k) => { if (!/^(xpo_|p_|pt_|att_)/.test(k)) delete g._cache[k]; });
  w.xoaDem = xoaDem;
  w.tua = (ms) => { g.__tua(ms); g._clock.advance(ms); xoaDem(); };
  w.now = () => g.Date.now();
  const mk = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  let gTok = '', gLuc = -1e15;
  w.gv = (a, b) => {
    if (w.now() - gLuc > 2 * GIO) { gTok = ok(g.call('loginAdminPassword', { password: mk })).token; gLuc = w.now(); }
    xoaDem();
    return g.call(a, Object.assign({ token: gTok }, b || {}));
  };
  w.set = (s) => ok(w.gv('adminSaveSettings', { settings: s }));
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: o.nv === false ? 'KHONG' : 'CO' });
  ok(w.gv('adminDeleteExam', { examId: 'DEMAU' }));
  const kho = K.install(g, { rows: khoHang(o), missingImages: 0 });
  w.set({ CHO_LUYEN_TAP: 'CO' });
  if (o.tn + o.ds + o.tl) {
    let r; do { r = ok(w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  }
  const by = {};
  kho.rows.forEach((x) => { by[x[0]] = x; });
  w.by = by;
  w.phan = (m) => { const d = String(by[m][cot('Dạng câu hỏi')]); return /III/.test(d) ? 'TL' : /II /.test(d) ? 'DS' : 'TN'; };
  w.chuong = (m) => String(by[m][cot('Chương')]);
  w.bai = (m) => String(by[m][cot('Bài')]);
  w.dung = (m) => { const d = String(by[m][cot('Đáp án')]); return w.phan(m) === 'DS' ? d.match(/Đúng|Sai/g).map((x) => (x === 'Đúng' ? 'D' : 'S')) : d; };
  w.sai = (m) => { const a = w.dung(m); return Array.isArray(a) ? a.map((x) => (x === 'D' ? 'S' : 'D')) : w.phan(m) === 'TN' ? (a === 'A' ? 'B' : 'A') : '-777'; };
  const vao = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; h.luc = w.now(); return h; };
  w.hs = (ten, lop) => vao({ id: ok(w.gv('adminSaveStudent', { student: { hoTen: ten, lop: lop || '12A1', ngaySinh: '03/04/2008' } })).id });
  w.a = vao({ id: 'HS0001' });
  w.em = (h, a, b) => { if (w.now() - h.luc > 6 * GIO) vao(h); xoaDem(); return g.call(a, Object.assign({ token: h.tok }, b || {})); };
  w.me = (h) => ok(w.em(h || w.a, 'xpMe'));
  w.nr = (h) => ok(w.em(h || w.a, 'nuocRut'));
  w.bang = (ten) => { const d = g._sheets[ten] ? g._sheets[ten]._data() : [[]]; return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]]))); };
  w.suaBang = (ten, fn) => { const d = g._sheets[ten]._data(); d.slice(1).forEach((r) => fn(r, (c) => { const i = d[0].indexOf(c); assert.ok(i >= 0, 'không có cột ' + c); return i; })); g.bumpGen_(ten); xoaDem(); };
  w.ngay = (n) => { const d = new Date(w.now() + n * DAY + 7 * GIO); return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; };
  w.ky = (n, x) => { const ten = (x && x.ten) || 'Kỳ thi thử nghiệm'; const r = ok(w.gv('adminKyThi', { op: 'luu', ky: Object.assign({ ten, ngay: typeof n === 'string' ? n : w.ngay(n), lop: '12', soNgay: '' }, x) })); return r.ds.filter((k) => k.ten === ten).slice(-1)[0]; };
  w.doiKy = (k, x) => ok(w.gv('adminKyThi', { op: 'luu', ky: Object.assign({ id: k.id, ten: k.ten, ngay: k.ngay, lop: k.lop, soNgay: k.soNgay }, x) }));
  /** Tua tới giờ VN cho trước: ('2027-06-28', 9, 0) */
  w.toi = (d, h = 9, m = 0) => { const dich = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), h - 7, m); assert.ok(dich > w.now(), 'chỉ tua tới'); w.tua(dich - w.now()); };
  w.thu = (thu, h = 9) => { // tua tới thứ (1 = T2 … 7 = CN) kế tiếp
    const v = new Date(w.now() + 7 * GIO), hn = v.getUTCDay() || 7, them = ((thu - hn + 7) % 7) || 7;
    w.toi(new Date(+v + them * DAY).toISOString().slice(0, 10), h);
  };
  w.mo = (h, act, body) => { const s = ok(w.em(h, act || 'thiThuStart', body)); return { s, q: giai(s.attemptToken).qids }; };
  /** fn(ma, i) → trả lời hoặc null (bỏ trống) */
  w.nop = (h, x, fn, giay, them) => {
    const ans = {}; x.q.forEach((m, i) => { const v = (fn || w.dung)(m, i); if (v != null) ans[i + 1] = v; });
    w.tua(giay * 1000);
    return w.em(h, 'submitExam', Object.assign({ attemptToken: x.s.attemptToken, answers: ans }, them));
  };
  w.thi = (h, fn, giay, them) => { const x = w.mo(h || w.a); return Object.assign(ok(w.nop(h || w.a, x, fn, giay == null ? 40 * 60 : giay, them)), { q: x.q }); };
  w.nhanh = (h, bai, fn, giay) => { const x = w.mo(h, 'practiceStart', { kieu: 'NHANH', bai: [bai] }); return Object.assign(ok(w.nop(h, x, fn, giay || 300)), { q: x.q }); };
  /** Đặt bộ đếm chương: { ten: [tỉ lệ từng câu…] } */
  w.demCh = (h, m) => {
    const hh = g.hhParse_((g.xpRowOf_(h.id, true) || {}).huyHieu); hh.tl = g.dayOf_(w.now());
    Object.keys(m).forEach((k) => { hh.ch[k] = { d: 0, n: m[k].length, vd: 0, g: m[k], l: '12' }; });
    g.withLock_(() => g.hhGhi_(h.id, g.xpRowOf_(h.id, true), hh)); g.__MEMO(); xoaDem();
  };
  w.hh = (h) => JSON.parse((w.bang('ThanhTich').find((x) => x['Mã HS'] === h.id) || {})['Huy hiệu (JSON)'] || '{}');
  w.xp = (h) => { g.__MEMO(); return +(g.xpRowOf_(h.id, true) || {}).xp || 0; };
  w.deTuan = () => { g.__MEMO(); return Array.from(g.nrTTRows_(true)); };
  w.qids = (d) => Array.from(g.nrQidsTT_(d));
  if (process.env.TUA_NGAY) w.tua(+process.env.TUA_NGAY * DAY); // thử chạy bộ này vào ngày khác trong năm
  w.thu(2);
  return w;
}
const namSau = (w) => new Date(w.now()).getUTCFullYear() + 1;
/** Ca đếm câu không lặp nhiều tuần: nếu sắp qua 01/07 (đổi năm học) thì dời sang giữa tháng 7. Ca vắt qua 01/07 kiểm riêng ở K-G6, K-G7. */
const tranhThang7 = (w) => { const s = new Date(w.now()), y = s.getUTCFullYear(), m = Date.UTC(y, 6, 1); if (w.now() < m && m - w.now() < 45 * DAY) { w.toi(y + '-07-10'); w.thu(2); } };
const deu = (n, v) => Array(n).fill(v);
/** Mọi lệnh học sinh đọc được: gom nội dung để dò dấu vết lời giải. */
function dauVet(w, h, ids) {
  const goi = [['bootstrap'], ['me'], ['listExams'], ['myStats'], ['myResults'], ['myResults', { loai: 'luyen' }], ['leaderboard'], ['practiceMeta'], ['notebook'],
    ['xpMe'], ['nuocRut'], ['nhomCuaEm'], ['hoiDapNhom'], ['huyHieuCuaEm'], ['bietDanhCuaEm'], ['xepHangXpTuan']];
  ids.forEach((id) => { goi.push(['getResult', { resultId: id }], ['notebookResult', { resultId: id }]); for (let s = 1; s <= 28; s++) goi.push(['hoiDapSoan', { rid: id, stt: s }]); });
  const lo = [];
  goi.forEach(([a, b]) => { const s = J(w.em(h, a, b)); const m = s.match(/DAUVET-[\d-]+HET/g); if (m || /"dapAn":"[^"]/.test(s)) lo.push(a + ' ' + J(b || '') + ' ' + (m || ['dapAn']).length); });
  return lo;
}

console.log('Pha 18 — kiểm thử độc lập (máy chủ):');

/* ---------- A. Kỳ thi, ngày bật / tắt ---------- */
t('K-A1 mốc nửa đêm: 23:58 ngày còn 31 chưa bật, 00:02 (còn 30) bật; hết ngày thi → tổng kết đúng 1 ngày rồi tắt', () => {
  const w = the();
  w.ky(31);
  w.tua(14 * GIO + 58 * PHUT); // 23:58
  eq(w.me().nr, undefined); eq(w.nr().bat, false);
  w.tua(4 * PHUT);
  let n = w.me().nr;
  eq(n.conNgay, 30); eq(n.cuoi7, 0); eq(n.homThi, 0);
  w.tua(22 * DAY); eq(w.me().nr.conNgay, 8); eq(w.me().nr.cuoi7, 0); assert.ok(w.me().nr.baiHomNay);
  w.tua(DAY); eq(w.me().nr.conNgay, 7); eq(w.me().nr.cuoi7, 1); eq(w.me().nr.baiHomNay, undefined);
  w.tua(7 * DAY); n = w.me().nr; eq(n.conNgay, 0); eq(n.homThi, 1); eq(n.sauThi, 0);
  assert.match(err(w.em(w.a, 'nuocRutDoiBai')), /không có bài ôn/);
  w.tua(23 * GIO + 57 * PHUT); eq(w.me().nr.homThi, 1, '23:59 ngày thi');
  w.tua(2 * PHUT); n = w.me().nr; eq(n.sauThi, 1); eq(n.homThi, 0);
  assert.match(err(w.em(w.a, 'thiThuStart')), /chưa ở chế độ nước rút/);
  w.tua(DAY); eq(w.me().nr, undefined); eq(w.nr().bat, false);
});
t('K-A2 hai kỳ chồng nhau cùng lớp: theo kỳ gần nhất; qua kỳ đầu chuyển sang kỳ sau, điểm đề thi thử đã làm vẫn còn', () => {
  const w = the();
  w.ky(9, { ten: 'Giữa kỳ', soNgay: '10' }); w.ky(29, { ten: 'Tốt nghiệp' });
  eq(w.me().nr.kyThi.ten, 'Giữa kỳ'); eq(w.me().nr.soNgay, 10);
  const r = w.thi(w.a, (m, i) => (i < 4 ? w.sai(m) : w.dung(m)));
  eq(r.thiThu.lanDau, true);
  w.tua(9 * DAY); eq(w.me().nr.kyThi.ten, 'Giữa kỳ'); eq(w.me().nr.homThi, 1);
  w.tua(DAY);
  const n = w.me().nr; eq(n.kyThi.ten, 'Tốt nghiệp'); eq(n.conNgay, 19);
  eq(w.nr().tienBo.ds.filter((x) => x.daLam).length, 1, 'đề tuần 1 vẫn trên đường tiến bộ');
  eq(w.nr().tienBo.hienTai, r.diem);
});
t('K-A3 kỳ của lớp khác, khối khác, kỳ tắt, kỳ đã qua: không ảnh hưởng em; em chuyển lớp thì theo kỳ của lớp mới', () => {
  const w = the({ tn11: 40, ds11: 8, tl11: 12 });
  w.ky(10, { ten: 'Khối 11', lop: '11' }); w.ky(12, { ten: 'Lớp A2', lop: '12A2' }); w.ky(5, { ten: 'Đã tắt', bat: false }); w.ky(-3, { ten: 'Đã qua' });
  eq(w.me().nr, undefined);
  const b = w.hs('Trần Thử', '12A2'); eq(w.me(b).nr.kyThi.ten, 'Lớp A2');
  const c = w.hs('Lê Thử', '11A1'); eq(w.me(c).nr.kyThi.ten, 'Khối 11');
  const qc = w.mo(c).q; assert.ok(qc.every((m) => /^L11/.test(m)), 'khối 11 chỉ nhận câu lớp 11');
  ok(w.gv('adminSaveStudent', { student: { id: w.a.id, hoTen: 'Học Sinh Mẫu', lop: '12A2', ngaySinh: '01/01/2008' } }));
  eq(w.me().nr.kyThi.ten, 'Lớp A2');
});
t('K-A4 dời ngày thi tới lui (25 → 45 → 5 → 25): bật / tắt đúng, không mất điểm, bài hôm nay và lượt đổi không được làm mới', () => {
  const w = the(), k = w.ky(25);
  const r = w.thi(w.a);
  ok(w.em(w.a, 'nuocRutDoiBai'));
  const b = w.me().nr.baiHomNay.bai;
  const ngay25 = k.ngay;
  w.doiKy(k, { ngay: w.ngay(45) }); eq(w.me().nr, undefined);
  w.doiKy(k, { ngay: w.ngay(5) }); let n = w.me().nr; eq(n.cuoi7, 1); eq(n.thiThu.daLam, 1); eq(n.diemHienTai, r.diem);
  w.doiKy(k, { ngay: ngay25 }); n = w.me().nr;
  eq(n.baiHomNay.bai, b); eq(n.doiDuoc, 0, 'không đổi thêm được bằng cách thầy dời ngày'); eq(n.diemHienTai, r.diem); eq(w.deTuan().length, 1);
});
tLoi('KT-3', 'K-A5 thầy xóa kỳ (hoặc dời ra ngoài 30 ngày) giữa ngày, em chưa làm việc nào: nhiệm vụ không được trỏ vào đề thi thử không vào được', () => {
  ['xoa', 'doi'].forEach((kieu) => {
    const w = the(), k = w.ky(25);
    assert.ok(w.me().nv.ds.some((x) => x.ma === 'THI_THU'));
    if (kieu === 'xoa') ok(w.gv('adminKyThi', { op: 'xoa', id: k.id })); else w.doiKy(k, { ngay: w.ngay(60) });
    const m = w.me();
    eq(m.nr, undefined);
    assert.ok(!w.em(w.a, 'thiThuStart').ok);
    assert.ok(!m.nv.ds.some((x) => x.ma === 'THI_THU' && !x.xong), kieu + ': còn nhiệm vụ ' + J(m.nv.ds.map((x) => x.chu)) + ' mà thiThuStart báo lỗi');
  });
});
t('K-A6 khai kỳ sai dữ liệu bị từ chối, không ghi dòng; ngày nhuận đúng; học sinh không khai được', () => {
  const w = the({ tn: 0, ds: 0, tl: 0 });
  const thu = (x) => w.gv('adminKyThi', { op: 'luu', ky: Object.assign({ ten: 'Kỳ', ngay: '25/06/2027', lop: '12', soNgay: '' }, x) });
  [{ ten: '   ' }, { ten: 'x'.repeat(81) }, { ngay: '' }, { ngay: '29/02/2027' }, { ngay: '31/04/2027' }, { ngay: 'mai' }, { ngay: '25/13/2027' }, { lop: '' }, { lop: ' , ;' }, { lop: 'A1' },
    { lop: '12A1, chuyên' }, { soNgay: '2' }, { soNgay: '121' }, { soNgay: '3.5' }, { soNgay: 'abc' }, { soNgay: '-5' }].forEach((x) => err(thu(x)));
  eq(w.bang('KyThi').length, 0);
  ok(thu({ ngay: '29/02/2028' })); ok(thu({ ten: 'Hai mốc', soNgay: '3' })); ok(thu({ ten: '<b>x</b>', soNgay: '120' }));
  eq(w.bang('KyThi').length, 3);
  err(w.gv('adminKyThi', { op: 'xoa', id: 'KHONG_CO' })); err(w.gv('adminKyThi', { op: 'luu', ky: { id: 'KHONG_CO', ten: 'a', ngay: '25/06/2027', lop: '12' } }));
  err(w.em(w.a, 'adminKyThi', { op: 'luu', ky: { ten: 'Em khai', ngay: '25/06/2027', lop: '12' } })); err(w.em(w.a, 'adminKyThi'));
  eq(w.bang('KyThi').length, 3);
});
t('K-A7 ngày nghỉ chung: vẫn đếm ngược, không giao nhiệm vụ; ngày trước kỳ thi và ngày thi không giao', () => {
  const w = the(); w.ky(20);
  w.set({ CHUOI_NGAY_NGHI: w.ngay(0) + ', ' + w.ngay(1) });
  let m = w.me(); eq(m.nr.nghi, 1); eq(m.nr.conNgay, 20); eq(m.nv.ds.length, 0);
  assert.ok(w.thi(w.a).thiThu.lanDau, 'ngày nghỉ vẫn tự làm đề thi thử được');
  w.tua(2 * DAY); m = w.me(); eq(m.nr.nghi, 0); assert.ok(m.nv.ds.length >= 1);
  w.tua(17 * DAY); m = w.me(); eq(m.nr.conNgay, 1); eq(m.nv.ds.length, 0);
  w.tua(DAY); m = w.me(); eq(m.nr.homThi, 1); eq(m.nv.ds.length, 0);
});

/* ---------- B. Bản đồ chương, bài hôm nay ---------- */
t('K-B1 ngưỡng 49,9 / 50 / 69,9 / 70 và 9 / 10 câu', () => {
  const w = the(); w.ky(25);
  const mau = (gs) => { w.demCh(w.a, { [CH[0]]: gs }); const c = w.nr().banDo.find((x) => x.ten === CH[0]); return [c.mau, c.thieu, c.pct]; };
  assert.deepStrictEqual(mau(deu(9, 50).concat(49)), ['do', 0, 49], '49,9% là đỏ và không ghi 50%');
  assert.deepStrictEqual(mau(deu(10, 50)), ['vang', 0, 50]);
  assert.deepStrictEqual(mau(deu(9, 70).concat(69)), ['vang', 0, 69], '69,9% là vàng');
  assert.deepStrictEqual(mau(deu(10, 70)), ['xanh', 0, 70]);
  assert.deepStrictEqual(mau(deu(9, 100)).slice(0, 2), ['xam', 1], '9 câu đúng hết vẫn xám, "chưa đủ dữ liệu"');
  assert.deepStrictEqual(mau(deu(10, 100)).slice(0, 2), ['xanh', 0]);
});
t('K-B2 21 ngày liền: mỗi ngày một bài có thật trong kho, không lặp chương hai ngày liền, chương đỏ dày hơn vàng, vàng dày hơn xanh', () => {
  const w = the(); w.ky(29);
  w.demCh(w.a, { [CH[0]]: deu(20, 30), [CH[1]]: deu(20, 60), [CH[2]]: deu(20, 90) });
  const bais = new Set(Object.values(w.by).map((r) => r[cot('Bài')])), ds = [];
  for (let i = 0; i < 21; i++) { const b = w.me().nr.baiHomNay; assert.ok(bais.has(b.bai), b.bai); ds.push(b); w.tua(DAY); }
  ds.forEach((b, i) => { if (i) assert.notStrictEqual(b.chuong, ds[i - 1].chuong); });
  const n = CH.map((c) => ds.filter((b) => b.chuong === c).length);
  assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] >= 1, J(n));
});
t('K-B3 đổi bài: đúng một lần, lần hai bị từ chối, hôm sau đổi lại được; nhiệm vụ Ôn bài đổi theo và làm bài mới thì xong, bài cũ thì không', () => {
  const w = the(); w.ky(25); w.demCh(w.a, { [CH[0]]: deu(20, 30), [CH[1]]: deu(20, 90), [CH[2]]: deu(20, 90) });
  const cu = w.me().nr.baiHomNay.bai, moi = ok(w.em(w.a, 'nuocRutDoiBai')).baiHomNay.bai;
  assert.notStrictEqual(cu, moi); err(w.em(w.a, 'nuocRutDoiBai')); eq(w.me().nr.baiHomNay.bai, moi);
  w.nhanh(w.a, cu); let on = w.me().nv.ds.find((x) => x.ma === 'ON_BAI'); eq(on.goi.bai, moi); assert.ok(!on.xong, 'làm bài cũ không tính');
  w.nhanh(w.a, moi); on = w.me().nv.ds.find((x) => x.ma === 'ON_BAI'); assert.ok(on.xong);
  w.tua(DAY); eq(w.me().nr.doiDuoc, 1);
});

/* ---------- C. Đề thi thử ---------- */
t('K-C1 5 đề liền: 18/4/6, không câu nào ra hai lần, chương rải theo tỉ lệ kho (3:2:1), hai em cùng đề', () => {
  const w = the({ tn: 180, ds: 36, tl: 54, ti: [0, 0, 0, 1, 1, 2] }); tranhThang7(w); w.ky(40, { soNgay: '45' });
  const b = w.hs('Bạn Cùng Khối', '12A2'), da = new Set();
  for (let t0 = 0; t0 < 5; t0++) {
    const x = w.mo(w.a), y = w.mo(b);
    assert.deepStrictEqual(x.q.slice().sort(), y.q.slice().sort(), 'cả khối cùng đề');
    const d = { TN: 0, DS: 0, TL: 0 }, ch = {};
    x.q.forEach((m) => { d[w.phan(m)]++; assert.ok(!da.has(m), 'lặp câu ' + m); da.add(m); if (w.phan(m) === 'TN') ch[w.chuong(m)] = (ch[w.chuong(m)] || 0) + 1; });
    assert.deepStrictEqual(d, { TN: 18, DS: 4, TL: 6 });
    const n = Object.keys(ch).sort().map((k) => ch[k]);
    assert.ok(n.length === 3 && Math.abs(n[0] - 9) <= 1 && Math.abs(n[1] - 6) <= 1 && Math.abs(n[2] - 3) <= 1, 'rải chương ' + J(ch));
    ok(w.nop(w.a, x, null, 2400));
    w.tua(7 * DAY);
  }
  eq(w.deTuan().length, 5); eq(w.nr().tienBo.soDe, 5); eq(w.nr().tienBo.soTinh, 3);
});
t('K-C2 kho thiếu từng phần: thiếu I, không có II, thiếu III → vẫn phát, ghi đúng số thiếu, chấm và chia phần đúng', () => {
  [[10, 0, 3, { TN: 8, DS: 4, TL: 3 }], [18, 2, 6, { DS: 2 }], [0, 4, 6, { TN: 18 }], [18, 4, 0, { TL: 6 }]].forEach(([tn, ds, tl, thieu]) => {
    const w = the({ tn, ds, tl }); w.ky(25);
    const n = w.me().nr.thiThu; assert.deepStrictEqual(n.thieu, thieu); eq(n.soCau, tn + ds + tl);
    const cb = ok(w.gv('adminKyThi')).ds[0].canhBao[0]; assert.ok(cb.thieu.length >= 1, 'thầy thấy cảnh báo');
    const x = w.mo(w.a); assert.ok(x.s.exam && J(x.s).includes('kho chưa đủ'), 'em thấy ghi chú thiếu');
    const r = ok(w.nop(w.a, x, null, 2400)); eq(r.diem, 10);
    const p = r.thiThu.phan; assert.ok(Math.abs(p.I[1] + p.II[1] + p.III[1] - 10) < 0.02, J(p));
  });
});
t('K-C3 kho rỗng / khối không có câu: vẫn có thẻ đếm ngược, không giao nhiệm vụ thi thử, báo lỗi dễ hiểu, không ghi đề rỗng', () => {
  const w = the({ tn: 0, ds: 0, tl: 0 }); w.ky(25);
  const m = w.me(); eq(m.nr.conNgay, 25); eq(m.nr.thiThu, undefined); eq(m.nr.baiHomNay, undefined);
  assert.ok(!(m.nv.ds || []).some((x) => x.ma === 'THI_THU' || x.ma === 'ON_BAI'));
  assert.match(err(w.em(w.a, 'thiThuStart')), /chưa có đề thi thử/); eq(w.deTuan().length, 0);
  eq(w.nr().banDo.length, 0);
  eq(ok(w.gv('adminKyThi')).ds[0].canhBao[0].soChuong, 0);
});
t('K-C4 câu của đề Kiểm tra đang mở: không vào đề thi thử; thầy mở đề Kiểm tra SAU khi ghép thì câu đó bị rút khỏi lượt làm và lời giải ẩn', () => {
  const w = the({ tn: 30, ds: 6, tl: 8 });
  const deKT = (mas, ket) => ok(w.gv('adminSaveExam', { exam: { tieuDe: 'Kiểm tra 15 phút', trangThai: 'MO', thoiGian: 15, hienLoiGiai: 'SAU_DONG', loaiDe: 'KIEM_TRA', ketThuc: ket },
    questions: ok(w.gv('adminBankToQuestions', { maKho: mas })).questions }));
  const tn = Object.keys(w.by).filter((m) => w.phan(m) === 'TN');
  deKT(tn.slice(0, 8), w.ngay(3) + ' 21:00');
  w.ky(25);
  const x = w.mo(w.a); assert.ok(!x.q.some((m) => tn.slice(0, 8).includes(m)), 'lấy trúng câu đề Kiểm tra đang mở');
  const trong = x.q.slice(0, 2); // hai câu của đề thi thử nay vào đề Kiểm tra mới
  deKT(trong, w.ngay(3) + ' 21:00');
  const b = w.hs('Bạn Vào Sau'), y = w.mo(b);
  assert.ok(!y.q.some((m) => trong.includes(m)), 'câu của đề Kiểm tra vừa mở vẫn phát cho em');
  const r = ok(w.nop(w.a, x, null, 2400)); // em A đã mở trước đó
  const an = r.items.filter((i) => i.an); eq(an.length, 2); assert.ok(an.every((i) => i.dapAn === undefined && !i.loiGiai));
  w.tua(4 * DAY);
  assert.ok(ok(w.em(w.a, 'getResult', { resultId: r.id })).items.every((i) => i.dapAn !== undefined), 'đề Kiểm tra đóng thì hiện');
});
t('K-C5 thầy bỏ câu lúc A đang làm: A không bị chấm câu đó, B vào sau nhận đề đã thay; A nộp rồi thì thầy không bỏ được nữa; câu bỏ không quay lại các tuần sau', () => {
  const w = the({ tn: 60, ds: 12, tl: 18 }); tranhThang7(w); w.ky(29);
  const b = w.hs('Bạn B'), x = w.mo(w.a), bo = x.q[3], id = w.deTuan()[0].id;
  const kq = ok(w.gv('adminThiThuBoCau', { id, ma: bo })); assert.ok(kq.thay && kq.thay !== bo); eq(w.phan(kq.thay), w.phan(bo)); eq(w.chuong(kq.thay), w.chuong(bo));
  err(w.gv('adminThiThuBoCau', { id, ma: bo }));
  const y = w.mo(b); assert.ok(!y.q.includes(bo) && y.q.includes(kq.thay)); eq(y.q.length, 28);
  const r = ok(w.nop(w.a, x, (m) => (m === bo ? w.sai(m) : w.dung(m)), 2400)); eq(r.tongCau, 27); eq(r.diem, 10); eq(r.thiThu.lanDau, true);
  assert.match(err(w.gv('adminThiThuBoCau', { id, ma: y.q[0] })), /Đã có em làm/);
  eq(ok(w.nop(b, y, null, 2400)).diem, 10);
  for (let i = 0; i < 2; i++) { w.tua(7 * DAY); const q = w.mo(w.a).q; assert.ok(!q.includes(bo) && !q.includes(kq.thay)); }
});
t('K-C6 ranh giới "làm đủ": 14/28 câu và đúng 1/3 thời gian là lượt đầu; 13 câu, hoặc thiếu 1 giây thì chưa tính', () => {
  const w = the(); w.ky(25);
  const lam = (so, giay) => { const h = w.hs('Em ' + so + '-' + giay); return w.thi(h, (m, i) => (i < so ? w.dung(m) : null), giay).thiThu; };
  eq(lam(14, 1000).lanDau, true); eq(lam(28, 1000).lanDau, true);
  let r = lam(13, 2900); eq(r.lanDau, false); eq(r.chuaTinh, 1);
  r = lam(28, 998); eq(r.lanDau, false); eq(r.chuaTinh, 1);
});
t('K-C7 lượt đầu đủ điểm thấp, làm lại 10 điểm: tiến bộ, điểm hiện tại, bảng thầy vẫn theo lượt đầu; lượt sau không thêm huy hiệu', () => {
  const w = the(); w.ky(25);
  const r1 = w.thi(w.a, (m, i) => (i < 20 ? w.sai(m) : w.dung(m))), r2 = w.thi(w.a);
  eq(r2.diem, 10); eq(r2.thiThu.lanDau, false); assert.ok(!r2.thiThu.chuaTinh && !r2.thiThu.len);
  eq(w.me().nr.diemHienTai, r1.diem); eq(w.hh(w.a).dem.tt, 1); assert.ok(!w.hh(w.a).co.nrUp);
  eq(ok(w.gv('adminNuocRut', { lop: '12A1' })).hocSinh.find((h) => h.id === w.a.id).diem[0], r1.diem);
});
t('K-C8 tuần cuối: còn 3 ngày vẫn ghép, còn 2 ngày thì không, em làm được đề tuần trước; mở đề tuần trước, nộp tuần sau vẫn vào đúng tuần', () => {
  for (const [con, so] of [[3, 2], [2, 1]]) {
    const w = the(); w.thu(1); w.ky(7 + con); w.me(); eq(w.deTuan().length, 1); w.tua(7 * DAY);
    const n = w.me().nr; eq(n.conNgay, con); eq(w.deTuan().length, so); eq(n.thiThu.so, so); assert.ok(w.thi(w.a).thiThu.lanDau);
  }
  const w = the(); w.ky(25); w.thu(7, 23); const x = w.mo(w.a), id = w.deTuan()[0].id; w.tua(90 * PHUT); // sang thứ Hai
  const r = ok(w.nop(w.a, x, null, 60)); eq(r.thiThu.id, id); eq(r.thiThu.lanDau, true);
  eq(w.me().nr.thiThu.daLam, 0, 'đề tuần mới vẫn chưa làm'); eq(w.nr().tienBo.soDe, 1);
});
t('K-C9 em đang làm thì thầy tắt nước rút / xóa kỳ: vẫn nộp được, có điểm và lời giải; bật lại thì điểm hiện trên đường tiến bộ', () => {
  const w = the(), k = w.ky(25), x = w.mo(w.a);
  w.set({ CHO_NUOC_RUT: 'KHONG' }); ok(w.gv('adminKyThi', { op: 'xoa', id: k.id }));
  const r = ok(w.nop(w.a, x, null, 2400)); eq(r.diem, 10); assert.ok(r.items.every((i) => i.dapAn !== undefined));
  eq(w.me().nr, undefined); assert.match(err(w.em(w.a, 'nuocRut')), /đang tắt/);
  w.set({ CHO_NUOC_RUT: 'CO' }); w.ky(25); eq(w.me().nr.diemHienTai, 10); eq(w.me().nr.thiThu.daLam, 1);
});
t('K-C10 đề thi thử không vào điểm thật: Kết quả, Sổ điểm của thầy, thống kê và lịch sử đề thi của em không đổi', () => {
  const w = the(); w.ky(25);
  const chup = () => J([ok(w.gv('adminResults', {})), ok(w.gv('adminGradebook', {})), ok(w.em(w.a, 'myStats')), ok(w.em(w.a, 'myResults'))]);
  const truoc = chup(); w.thi(w.a); eq(chup(), truoc);
  eq(w.bang('KetQua').length, 0); const r = w.bang('KetQuaLuyenTap'); eq(r.length, 1); eq(r[0]['Mã đề'] || r[0]['Mã Đề'], w.deTuan()[0].id);
});

t('K-C11 hai em cùng khối mở trang lần đầu trong tuần đúng cùng lúc: chỉ một đề được ghép, hai em cùng đề', () => {
  const w = the(); w.ky(25); const b = w.hs('Em Mở Cùng Lúc', '12A2');
  const LS = w.g.LockService, cu = LS.getScriptLock; let xb = null, n = 0;
  LS.getScriptLock = () => { const l = cu(); return { releaseLock: () => l.releaseLock(), waitLock: (ms) => { // em A đang chờ khóa để ghép thì em B chạy trọn lượt của mình
    if (!n && /nrGhep_/.test(new Error().stack)) { n = 1; w.g.__giu = vm.runInContext('MEMO_', w.g); xb = w.mo(b); vm.runInContext('MEMO_ = __giu', w.g); }
    return l.waitLock(ms); } }; };
  let xa; try { xa = w.mo(w.a); } finally { LS.getScriptLock = cu; }
  eq(n, 1, 'phải tới bước ghép'); eq(w.deTuan().length, 1); assert.deepStrictEqual(xa.q.slice().sort(), xb.q.slice().sort());
});

/* ---------- D. Lộ đáp án ---------- */
t('K-D1 lúc phát đề không có đáp án; sau bài "Chưa tính" không lệnh nào của em trả đáp án / lời giải; làm lại đủ thì hiện ở cả hai bài', () => {
  const w = the(); w.ky(25);
  const b = w.hs('Bạn Nhóm'); ok(w.gv('adminNhomLuu', { ten: 'Lượng tử', lop: '12A1', ids: [w.a.id, b.id] }));
  const x = w.mo(w.a); assert.ok(!/DAUVET|"dapAn"|"loiGiai"/.test(J(x.s)));
  const r1 = ok(w.nop(w.a, x, (m, i) => (i < 10 ? w.sai(m) : null), 1500)); eq(r1.thiThu.chuaTinh, 1);
  assert.ok(!/DAUVET/.test(J(r1)));
  assert.deepStrictEqual(dauVet(w, w.a, [r1.id]), []);
  err(w.em(w.a, 'practiceStart', { kieu: 'CAU_SAI' })); // không thành câu sai
  err(w.em(w.a, 'practiceStart', { kieu: 'KHAC_PHUC', keys: x.q.slice(0, 5) }));
  err(w.em(w.a, 'notebookItem', { keys: x.q.slice(0, 3) }));
  err(w.em(w.a, 'hoiDapHoi', { key: x.q[0], noiDung: 'Câu này mình chưa hiểu chỗ nào' }));
  err(w.em(b, 'getResult', { resultId: r1.id }));
  const r2 = w.thi(w.a); assert.ok(r2.items.every((i) => /DAUVET/.test(i.loiGiai)));
  assert.ok(ok(w.em(w.a, 'getResult', { resultId: r1.id })).items.every((i) => /DAUVET/.test(i.loiGiai)));
});
t('K-D2 bài chưa tính, em không làm lại: lời giải ẩn khi đề còn làm lại được, sang tuần có đề mới thì hiện (KT-6, bản 1.19.3); các bài chưa tính vẫn không vào Sổ tay', () => {
  const w = the(); w.ky(28);
  const r = w.thi(w.a, () => null, 60);
  assert.ok(ok(w.em(w.a, 'getResult', { resultId: r.id })).items.every((i) => i.an && !i.loiGiai));
  w.tua(8 * DAY); w.me(); assert.ok(ok(w.em(w.a, 'getResult', { resultId: r.id })).items.every((i) => i.loiGiai));
  eq(ok(w.em(w.a, 'notebook')).items.length, 0);
});
tLoi('KT-1', 'K-D3 bài "Chưa tính" không được cho em biết câu nào đúng / sai: nếu có thì nộp vội vài lượt là dò ra đáp án rồi lượt đầu 10 điểm', () => {
  const w = the(); w.ky(25);
  const TN = {}, DS = {}; let q = [];
  const lat = (i) => ['D', 'D', 'D', 'D'].map((c, k) => (k === i ? 'S' : c));
  for (let v = 0; v < 4; v++) { // mỗi lượt vội 1 phút: Phần I thử lần lượt A–D, Phần II xem "đúng mấy ý"
    const x = w.mo(w.a), r = ok(w.nop(w.a, x, (m) => (w.phan(m) === 'TN' ? 'ABCD'[v] : w.phan(m) === 'DS' ? lat(v - 1) : '0'), 60));
    eq(r.thiThu.chuaTinh, 1); q = x.q;
    r.items.forEach((i) => { const m = x.q[i.stt - 1]; if (i.loai === 'TN' && i.correct) TN[m] = 'ABCD'[v]; if (i.loai === 'DS') (DS[m] = DS[m] || [])[v] = i.nCorrect; });
  }
  const suy = (n) => { const y = [1, 2, 3].map((k) => (n[k] < n[0] ? 'D' : 'S')); return y.concat(n[0] - y.filter((c) => c === 'D').length === 1 ? 'D' : 'S'); };
  const r = w.thi(w.a, (m) => (w.phan(m) === 'TN' ? TN[m] || null : w.phan(m) === 'DS' ? (DS[m][0] == null ? null : suy(DS[m])) : null), 1100);
  const soTN = q.filter((m) => w.phan(m) === 'TN').length;
  assert.ok(Object.keys(TN).length < soTN / 2 && r.diem < 5, `sau 4 lượt × 1 phút (không cần biết làm câu nào) dò được ${Object.keys(TN).length}/${soTN} đáp án Phần I và Phần II; lượt sau 18 phút: lanDau = ${r.thiThu.lanDau}, điểm tính vào đường tiến bộ = ${r.diem}`);
});
tLoi('KT-2', 'K-D4 "Lời giải chỉ hiện với em đã nộp": bạn cùng nhóm hỏi câu của đề thi thử tuần này, em CHƯA làm mở câu hỏi không được thấy đáp án', () => {
  const w = the(); w.ky(25);
  const b = w.hs('Bạn Làm Trước'); ok(w.gv('adminNhomLuu', { ten: 'Lượng tử', lop: '12A1', ids: [w.a.id, b.id] }));
  const r = w.thi(b, (m, i) => (i < 3 ? w.sai(m) : w.dung(m)));
  const q = ok(w.em(b, 'hoiDapHoi', { key: r.q[0], noiDung: 'Câu này mình chưa hiểu chỗ nào' }));
  eq(w.me().nr.thiThu.daLam, 0);
  const s = J(w.em(w.a, 'hoiDapXem', { id: q.id }));
  assert.ok(!/DAUVET/.test(s) && !/"dapAn":"[^"]/.test(s), 'em chưa làm đề đã thấy đáp án + lời giải của câu trong đề thi thử tuần này');
});
t('K-D5 dữ liệu bạn khác: không xem được bài, không nộp hộ bằng mã lượt của bạn, mã lượt không dùng lại; tham số lạ không đổi được em / lớp', () => {
  const w = the(); w.ky(25); const b = w.hs('Bạn Khác');
  const r = w.thi(w.a); assert.match(err(w.em(b, 'getResult', { resultId: r.id })), /không xem được/);
  const x = w.mo(w.a); assert.ok(!w.nop(b, x, null, 2400).ok, 'nộp bằng lượt của bạn');
  const r2 = ok(w.nop(w.a, x, null, 1)); const r3 = ok(w.nop(w.a, x, (m) => w.sai(m), 1)); eq(r3.id, r2.id); eq(r3.diem, r2.diem);
  eq(w.bang('KetQuaLuyenTap').length, 2);
  eq(ok(w.em(b, 'nuocRut', { studentId: w.a.id, sid: w.a.id, lop: '12A2' })).tienBo.soDe, 0);
  ['adminKyThi', 'adminNuocRut', 'adminThiThuXem', 'adminThiThuBoCau'].forEach((a) => { err(w.em(w.a, a, { lop: '12A1', id: r.thiThu.id, ma: r.q[0] })); assert.ok(!w.g.call(a, {}).ok); });
  ['nuocRut', 'nuocRutDoiBai', 'thiThuStart'].forEach((a) => assert.ok(!w.g.call(a, {}).ok, 'chưa đăng nhập'));
  assert.ok(!w.gv('thiThuStart').ok);
  err(w.em(w.a, 'practiceStart', { kieu: 'THI_THU' }));
});

tLoi('KT-5', 'K-D6 đề chung của nhóm (Pha 16) cũng để câu của đề thi thử tuần sau cùng như Đề nhanh, khi kho còn câu khác', () => {
  const w = the({ tn: 240, ds: 60, tl: 90 }); w.ky(25); w.me();
  const de = new Set(w.qids(w.deTuan()[0])), bais = [...new Set(w.qids(w.deTuan()[0]).map(w.bai))];
  let nhom = 0, nhanh = 0, tong = 0;
  for (let k = 0; k < 5; k++) bais.forEach((b) => { w.g.__MEMO(); const q = Array.from(w.g.phChonNhanh_({ id: w.a.id, lop: '12A1' }, b).qids); tong += q.length; nhom += q.filter((m) => de.has(m)).length;
    nhanh += w.mo(w.a, 'practiceStart', { kieu: 'NHANH', bai: [b] }).q.filter((m) => de.has(m)).length; });
  eq(nhanh, 0, 'Đề nhanh đã tránh');
  assert.ok(!nhom, `đề chung của nhóm có ${nhom}/${tong} câu là câu đề thi thử tuần này, kèm lời giải khi nộp`);
});
tLoi('KT-6', 'K-D7 bài "Chưa tính" của tuần trước: em không làm lại đề đó được nữa thì lời nhắc không được hứa "lời giải hiện khi em làm lại đề này"', () => {
  const w = the(); w.ky(25); const r = w.thi(w.a, () => null, 60); w.tua(7 * DAY);
  assert.notStrictEqual(w.mo(w.a).s.thiThu.id, r.thiThu.id);
  const i = ok(w.em(w.a, 'getResult', { resultId: r.id })).items[0];
  assert.ok(!i.an || !/làm lại đề này/.test(i.anNote), `sang tuần mới vẫn ghi: "${i.anNote}" (thật ra tự hiện sau 14 ngày)`);
});

/* ---------- E. Nhiệm vụ, XP, huy hiệu ---------- */
t('K-E1 +25 đúng một lần mỗi ngày: nộp lại cùng lượt, làm thêm đề, mở lại trang đều không cộng nữa; tổng XP khớp', () => {
  const w = the(); w.ky(25);
  const n = w.me().nv; eq(n.luat.NV_DU, 25); assert.deepStrictEqual(Array.from(n.ds, (x) => x.ma), ['THI_THU', 'ON_BAI']);
  const cong = []; const ghi = (r) => { (r.xp && r.xp.cong || []).forEach((c) => cong.push([c.ma, c.xp])); return r; };
  const x = w.mo(w.a); ghi(ok(w.nop(w.a, x, null, 2400))); w.nop(w.a, x, null, 1);
  const bai = w.me().nr.baiHomNay.bai; ghi(w.nhanh(w.a, bai)); ghi(w.nhanh(w.a, bai)); ghi(w.thi(w.a)); w.me(); w.me();
  assert.deepStrictEqual(cong.filter((c) => c[0] === 'NV_DU'), [['NV_DU', 25]], J(cong));
  eq(cong.filter((c) => c[0] === 'NV').reduce((a, c) => a + c[1], 0), 20);
  eq(w.xp(w.a), cong.reduce((a, c) => a + c[1], 0), 'XP lưu = tổng các dòng cộng');
  eq(w.hh(w.a).dem.nrNv, 1);
});
t('K-E2 em làm yếu thật (đúng 4/28, 45 phút): lượt đầu, xong nhiệm vụ, không XP luyện tập; em nộp vội: không xong nhiệm vụ, không huy hiệu, không vào chuỗi ngày', () => {
  const w = the(); w.ky(25); const b = w.hs('Em Nộp Vội'); w.me(); w.me(b);
  const r = w.thi(w.a, (m, i) => (i < 24 ? w.sai(m) : w.dung(m)), 2700); eq(r.thiThu.lanDau, true);
  assert.ok(w.me().nv.ds.find((x) => x.ma === 'THI_THU').xong); assert.ok(!r.xp.cong.some((c) => c.ma === 'LUYEN')); assert.ok(w.hh(w.a).co.nr1);
  w.thi(b, null, 120); const m = w.me(b);
  assert.ok(!m.nv.ds.find((x) => x.ma === 'THI_THU').xong); eq(w.xp(b), 0); assert.ok(!(w.hh(b).co || {}).nr1); assert.ok(!(w.hh(b).ch || {})[CH[0]], 'không vào bản đồ chương');
});
t('K-E3 14 ngày làm hết việc bằng đường làm bài thật: mở "Mười bốn ngày nước rút" đúng ngày thứ 14; mỗi ngày +25', () => {
  const w = the({ tn: 200, ds: 40, tl: 60 }); w.ky(27);
  let du = 0;
  for (let i = 1; i <= 14; i++) {
    const m = w.me();
    m.nv.ds.forEach((v) => {
      if (v.xong) return;
      const r = v.ma === 'THI_THU' ? w.thi(w.a) : v.ma === 'ON_BAI' ? w.nhanh(w.a, v.goi.bai) : w.thiCo(v);
      (r.xp.cong || []).forEach((c) => { if (c.ma === 'NV_DU') du += c.xp; });
    });
    assert.ok(w.me().nv.du, 'ngày ' + i + ' xong hết: ' + J(w.me().nv.ds));
    eq(!!w.hh(w.a).co.nr14, i === 14, 'ngày ' + i);
    w.tua(DAY - (w.now() - Math.floor((w.now() + 7 * GIO) / DAY) * DAY + 7 * GIO) + 9 * GIO); // 09:00 hôm sau
  }
  eq(du, 14 * 25);
});
t('K-E4 Về đích: làm đủ mọi tuần thì mở vào ngày thi (không sớm hơn), thiếu một tuần hoặc một tuần "Chưa tính" thì không', () => {
  const w = the(); w.ky(16); const b = w.hs('Thiếu Một'), c = w.hs('Một Bài Vội');
  for (let i = 0; i < 2; i++) { w.thi(w.a); if (!i) w.thi(b); else w.mo(b); w.thi(c, i ? null : undefined, i ? 100 : 2400); w.me(); w.tua(7 * DAY); }
  [w.a, b, c].forEach((h) => { if (w.me(h).nr.thiThu && !w.me(h).nr.thiThu.daLam && h === w.a) w.thi(h); });
  assert.ok(!w.hh(w.a).co.nrDich, 'chưa tới ngày thi');
  while (w.me().nr.conNgay > 0) w.tua(DAY);
  [w.a, b, c].forEach((h) => w.me(h));
  assert.ok(w.hh(w.a).co.nrDich, 'đủ đề: ' + J(w.nr().tienBo.ds)); assert.ok(!w.hh(b).co.nrDich); assert.ok(!w.hh(c).co.nrDich);
  const xp = w.xp(w.a); w.me(); eq(w.xp(w.a), xp, 'huy hiệu không cộng XP');
});
t('K-E5 Lên một bậc: hơn đề trước đúng 1 điểm thì có, 0,75 điểm thì không', () => {
  [[4, true], [3, false]].forEach(([k, co]) => { // mỗi câu Phần I 0,25 điểm
    const w = the(); w.ky(25); w.thi(w.a, (m, i) => (i < 6 ? w.sai(m) : w.dung(m)));
    w.tua(7 * DAY); const r = w.thi(w.a, (m, i) => (i < 6 - k ? w.sai(m) : w.dung(m)));
    eq(Math.round((r.diem - r.thiThu.truoc) * 100), k * 25); eq(!!w.hh(w.a).co.nrUp, co, k + ' câu');
  });
});
t('K-E6 làm qua nửa đêm, không mở trang chủ: tính lượt đầu; hôm sau không giao lại đề đã làm', () => {
  const w = the(); w.ky(25); w.tua(14 * GIO + 40 * PHUT); w.me();
  const r = w.thi(w.a, null, 40 * 60); eq(r.thiThu.lanDau, true);
  const m = w.me(); eq(m.nr.thiThu.daLam, 1); assert.ok(!m.nv.ds.some((x) => x.ma === 'THI_THU' && !x.xong), J(m.nv.ds));
});

/* ---------- F. Giáo viên ---------- */
t('K-F1 bảng thầy khớp từng em: điểm mỗi tuần = điểm em thấy; TB tuần, số em đã làm, tụt 2 tuần, chưa làm; em bị khóa / lớp khác không lẫn', () => {
  const w = the({ tn: 150, ds: 40, tl: 50 }); w.ky(29);
  const hs = [w.a, w.hs('Em Hai'), w.hs('Em Ba'), w.hs('Em Bốn')], la = w.hs('Em Lớp Khác', '12A2');
  const sai = [[2, 5, 9], [10, 4, 4], [3, null, 6], [null, null, null]]; // số câu sai mỗi tuần
  for (let tu = 0; tu < 3; tu++) { hs.forEach((h, i) => { if (sai[i][tu] != null) w.thi(h, (m, j) => (j < sai[i][tu] ? w.sai(m) : w.dung(m)), 1200); }); w.thi(la, (m, j) => (j < 20 ? w.sai(m) : w.dung(m)), 1200); if (tu < 2) w.tua(7 * DAY - 7200e3); }
  const d = ok(w.gv('adminNuocRut', { lop: '12A1' })); eq(d.siSo, 4);
  hs.forEach((h, i) => {
    const e = d.hocSinh.find((x) => x.id === h.id), tb = w.nr(h).tienBo;
    assert.deepStrictEqual(Array.from(e.diem), Array.from(tb.ds, (x) => (x.daLam ? x.diem : null)), 'em ' + i);
    eq(e.tut2, i === 0, 'tụt 2 tuần, em ' + i); eq(e.chuaLam, i === 3);
  });
  d.deTuan.forEach((x, k) => { const co = d.hocSinh.map((e) => e.diem[k]).filter((v) => v != null); eq(x.soLam, co.length); assert.ok(Math.abs(x.tb - co.reduce((a, b) => a + b, 0) / co.length) < 0.006); });
  assert.ok(!d.hocSinh.some((e) => e.id === la.id));
  ok(w.gv('adminSaveStudent', { student: { id: hs[1].id, hoTen: 'Em Hai', lop: '12A1', ngaySinh: '03/04/2008', trangThai: 'KHOA' } }));
  eq(ok(w.gv('adminNuocRut', { lop: '12A1' })).siSo, 3);
  assert.ok(ok(w.gv('adminNhac', { ids: [hs[3].id], noiDung: 'Em làm đề thi thử nhé', kenh: 'WEB' })));
});
t('K-F2 lớp chưa có kỳ, lớp lạ, chưa có đề nào: trả lời gọn, không lỗi', () => {
  const w = the(); let d = ok(w.gv('adminNuocRut', {})); eq(d.ky, undefined);
  w.ky(50); d = ok(w.gv('adminNuocRut', { lop: '12A1' })); eq(d.sapToi.conNgay, 50); eq(ok(w.gv('adminNuocRut', { lop: 'KHONG_CO' })).ky, undefined);
  assert.deepStrictEqual(Array.from(ok(w.gv('adminThiThuXem', {})).ds), []);
  w.ky(10); d = ok(w.gv('adminNuocRut', { lop: '12A1' })); eq(d.deNay, null); eq(d.hocSinh.length, 1);
  assert.match(err(w.gv('adminThiThuBoCau', { id: 'TT-x', ma: 'y' })), /Không tìm thấy/);
});
t('K-F3 bỏ tới khi kho hết câu thay: đề ngắn lại, ghi thiếu tăng, em vẫn làm và được 10 điểm', () => {
  const w = the({ tn: 20, ds: 4, tl: 6 }); w.ky(25); w.me(); const id = w.deTuan()[0].id;
  for (let i = 0; i < 3; i++) ok(w.gv('adminThiThuBoCau', { id, ma: w.deTuan()[0].qids.TN[0] }));
  const d = w.deTuan()[0]; eq(d.qids.TN.length, 17); eq(d.thieu.TN, 1); eq(w.thi(w.a).diem, 10);
});

/* ---------- G. Dữ liệu cũ, hiệu năng, công tắc ---------- */
t('K-G1 nâng cấp từ Sheet Pha 17 thật (dựng bằng Code.gs cũ, có bài và XP): trước setup chạy như cũ, sau setup + khai kỳ thì có nước rút, XP giữ nguyên', () => {
  const cu = the({ code: codeCu() }), h = cu.a;
  const bai = cu.bai(Object.keys(cu.by)[0]); cu.me(); cu.nhanh(h, bai); const xp = cu.xp(h); assert.ok(xp > 0);
  const w = the();
  ['HocSinh', 'KetQua', 'KetQuaLuyenTap', 'ThanhTich', 'NhatKyXP', 'CaiDat', 'LuyenTap', 'DeThi', 'CauHoi', 'HuyHieu', 'SoTay'].forEach((n) => { if (cu.g._sheets[n]) w.g._sheets[n]._setData(cu.g._sheets[n]._data().map((r) => r.slice())); });
  delete w.g._sheets.KyThi; delete w.g._sheets.ThiThu; Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]);
  const mk = w.g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const gv = (a, b) => { Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]); return w.g.call(a, Object.assign({ token: ok(w.g.call('loginAdminPassword', { password: mk })).token }, b)); };
  const em = { id: h.id, luc: -1e15 }; Object.assign(w.by, cu.by);
  let m = w.me(em); eq(m.nr, undefined); eq(m.xp, xp);
  eq(ok(gv('adminNuocRut', {})).ky, undefined); eq(ok(gv('adminKyThi', {})).ds.length, 0);
  w.g.setup(); w.g.setup();
  eq(w.g._sheets.KyThi._data().length, 1); eq(w.g._sheets.CaiDat._data().filter((r) => r[0] === 'CHO_NUOC_RUT').length, 1);
  ok(gv('adminKyThi', { op: 'luu', ky: { ten: 'Kỳ', ngay: w.ngay(20), lop: '12' } }));
  m = w.me(em); eq(m.nr.conNgay, 20); eq(m.xp, xp); assert.ok(w.thi(em).thiThu.lanDau); assert.ok(w.xp(em) > xp);
});
t('K-G2 nộp bài thường (đề luyện, đề thi): số lần đọc / ghi từng trang bằng bản trước Pha 18, cả khi chưa khai kỳ lẫn khi đang nước rút', () => {
  const do1 = (code, ky) => {
    const w = the({ code });
    if (ky) w.ky(25);
    const e = ok(w.gv('adminSaveExam', { exam: { tieuDe: 'Đề thường', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY', loaiDe: 'LUYEN_TAP' }, questions: ok(w.gv('adminBankToQuestions', { maKho: Object.keys(w.by).slice(0, 6) })).questions }));
    w.me();
    const ra = {};
    const x = w.mo(w.a, 'practiceStart', { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 });
    const an = {}; x.q.forEach((m, i) => { an[i + 1] = w.dung(m); });
    w.tua(300e3); w.g._resetStats(); ok(w.em(w.a, 'submitExam', { attemptToken: x.s.attemptToken, answers: an }));
    ra.luyen = J([w.g._stats.reads, w.g._stats.writes]);
    const s = ok(w.em(w.a, 'startExam', { examId: e.id || e.examId || (e.exam && e.exam.id) }));
    w.tua(700e3); w.g._resetStats(); ok(w.em(w.a, 'submitExam', { attemptToken: s.attemptToken, answers: { 1: 'A', 2: 'B', 3: 'C', 4: 'A', 5: 'A' } }));
    ra.thi = J([w.g._stats.reads, w.g._stats.writes]);
    return ra;
  };
  const cu = do1(codeCu()), moi = do1(undefined), nr = do1(undefined, true);
  const boTC = (x) => { const a = JSON.parse(x); assert.ok((a[0].ThuThach || 0) <= 1 && !a[1].ThuThach); delete a[0].ThuThach; return J(a); }; // Pha 19: thêm đúng một lần đọc trang ThuThach (nhỏ, có đệm 60 giây)
  eq(boTC(moi.luyen), cu.luyen); eq(boTC(moi.thi), cu.thi);
  [nr.luyen, nr.thi].forEach((s) => assert.ok(!/KyThi|ThiThu/.test(s), s));
});
t('K-G3 em ngoài nước rút: trang chủ chỉ đọc thêm trang KyThi, không ghi gì thêm so với bản cũ; mở lại trong nước rút không ghi', () => {
  const do1 = (code) => { const w = the({ code }); w.me(); w.xoaDem(); w.g._resetStats(); w.me(); return JSON.parse(J([w.g._stats.reads, w.g._stats.writes])); };
  const cu = do1(codeCu()), moi = do1(); const them = Object.keys(moi[0]).filter((k) => moi[0][k] !== cu[0][k]);
  assert.ok(them.every((k) => k === 'KyThi' || k === 'ThuThach'), J(them)); assert.deepStrictEqual(moi[1], cu[1]);
  const w = the(); w.ky(25); w.me(); w.me(); w.g._resetStats(); w.me(); assert.deepStrictEqual(Object.keys(w.g._stats.writes).filter((k) => w.g._stats.writes[k]), []);
});
t('K-G4 ô bị sửa hỏng tay: ThiThu.qids, ThanhTich.nuocRut, KyThi.ngày hỏng, hai dòng đề trùng → trang chủ và nộp bài không vỡ', () => {
  const w = the(); w.ky(25); w.me();
  w.suaBang('ThanhTich', (r, c) => { r[c('Nước rút (JSON)')] = '{hỏng'; }); assert.ok(w.me().nr.baiHomNay);
  w.suaBang('ThanhTich', (r, c) => { r[c('Nước rút (JSON)')] = '{"k":5,"lich":[1],"snap":"x","bai":{"ngay":1}}'; }); assert.ok(w.me().nr.baiHomNay);
  const d = w.g._sheets.ThiThu._data(); d.push(d[1].slice()); w.g.bumpGen_('ThiThu'); eq(w.me().nr.thiThu.so, 1);
  w.suaBang('ThiThu', (r, c) => { r[c('Câu (JSON)')] = 'hỏng'; }); const m = w.me(); eq(m.bat !== false, true); assert.ok(m.nr);
  w.suaBang('KyThi', (r, c) => { r[c('Ngày thi')] = 'cuối tháng'; }); eq(w.me().nr, undefined); ok(w.gv('adminKyThi'));
});
t('K-G5 công tắc: tắt luyện tập → còn đếm ngược, không đề thi thử, không giao việc cần luyện tập; tắt nhiệm vụ / huy hiệu vẫn chạy; tắt Thành tích → không có gì', () => {
  const w = the(); w.ky(25);
  w.set({ CHO_LUYEN_TAP: 'KHONG' }); let m = w.me(); eq(m.nr.conNgay, 25); eq(m.nr.thiThu, undefined); assert.ok(!m.nv.ds.some((x) => ['THI_THU', 'ON_BAI'].includes(x.ma))); err(w.em(w.a, 'thiThuStart'));
  w.set({ CHO_LUYEN_TAP: 'CO', CHO_HUY_HIEU: 'KHONG', CHO_NHIEM_VU: 'KHONG' }); m = w.me(); eq(m.nv, undefined); eq(m.nr.thiThu.soCau, 28); assert.ok(w.thi(w.a).thiThu.lanDau); eq(w.nr().veDich, undefined);
  w.set({ CHO_THANH_TICH: 'KHONG' }); m = w.em(w.a, 'xpMe'); assert.ok(!m.ok || !m.data.nr); err(w.em(w.a, 'nuocRut')); err(w.em(w.a, 'thiThuStart'));
});
t('K-G6 năm học: hai đề tháng 6 không lặp nhau; kỳ thi năm học sau được dùng lại câu, câu thầy bỏ thì không', () => {
  const w = the({ tn: 40, ds: 8, tl: 12 }); const Y = namSau(w); w.toi(Y + '-05-28'); w.thu(1); w.ky('25/06/' + Y, { ten: 'Tốt nghiệp' });
  w.me(); const bo = w.deTuan()[0].qids.TN[0]; ok(w.gv('adminThiThuBoCau', { id: w.deTuan()[0].id, ma: bo }));
  w.tua(7 * DAY); w.me(); const q1 = w.deTuan().map((d) => w.qids(d)); eq(q1.length, 2); eq(new Set([].concat(...q1)).size, q1[0].length + q1[1].length);
  w.toi(Y + '-12-04'); w.thu(1); w.ky('24/12/' + Y, { ten: 'Học kì I' }); const n = w.me().nr; eq(n.thiThu.soCau, 28, 'năm học mới dùng lại câu'); eq(n.thiThu.so, 1);
  assert.ok(!w.qids(w.deTuan().slice(-1)[0]).includes(bo)); eq(w.nr().tienBo.soDe, 0, 'không lẫn đề kỳ cũ');
});
tLoi('KT-4', 'K-G7 một kỳ bắc qua 01/07 (thi 20/07): các đề của cùng kỳ không lặp câu của nhau', () => {
  const w = the({ tn: 40, ds: 9, tl: 13 }); const Y = namSau(w); w.toi(Y + '-06-23'); w.thu(1); w.ky('20/07/' + Y);
  w.me(); w.tua(7 * DAY); w.me();
  const [a, b] = w.deTuan().map((d) => w.qids(d)); const lap = b.filter((m) => a.includes(m));
  assert.ok(!lap.length, `đề tuần cuối tháng 6 và tuần đầu tháng 7 của cùng một kỳ lặp ${lap.length}/${b.length} câu, dù kho còn câu chưa ra`);
});
t('K-G8 phiên bản, tính năng: có "nuocRut"; máy chủ cũ (bản 9702e3c) không trả nr', () => {
  assert.ok(ok(the({ tn: 0, ds: 0, tl: 0 }).g.call('publicConfig')).features.includes('nuocRut'));
  const cu = the({ code: codeCu(), tn: 0, ds: 0, tl: 0 }); assert.ok(!ok(cu.g.call('publicConfig')).features.includes('nuocRut')); eq(cu.me().nr, undefined);
});

console.log(`\n${dat} ca đạt, ${truot} ca trượt, ${ghiNhan.length} ghi nhận${ghiNhan.length ? ' (' + ghiNhan.join(', ') + ')' : ''}`);
