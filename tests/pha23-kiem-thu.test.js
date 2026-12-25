// Kiểm thử độc lập Pha 23 (vai KIỂM THỬ) — Cuốn lịch của em, phần máy chủ (docs/spec/pha-23-cuon-lich.md, TC-23.1 → 23.16).
//   node tests/pha23-kiem-thu.test.js        ONLY=<chữ trong tên bài> để chạy riêng
// Lỗi đã báo cáo mang mã KT-… trong tên bài. Dữ liệu tự soạn, PIN lấy từ máy chủ giả lúc chạy.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let dat = 0;
function t(ten, fn) {
  if (process.env.ONLY && !ten.includes(process.env.ONLY)) return;
  try { fn(); dat++; console.log('  ✓ ' + ten); } catch (e) { console.error('  ✗ ' + ten + '\n    ' + String(e.message || e).split('\n').slice(0, 24).join('\n    ')); process.exitCode = 1; }
}
const J = (x) => JSON.parse(JSON.stringify(x));
const bang = (a, b, m) => assert.deepStrictEqual(J(a), J(b), m);
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const loi = (r) => { assert.ok(!r.ok, 'lẽ ra phải bị chặn, máy chủ lại nhận'); return r.error; };
const cotDA = K.HEADER.indexOf('Đáp án');
const COT = 'Ngày học theo tháng (JSON)';
const qids = (tok) => JSON.parse(Buffer.from(tok.split('.')[0], 'base64url').toString()).qids;

/** Thế giới thử: đồng hồ của Code.gs tua được; luc = giờ Việt Nam "2026-12-01 09:00". */
function theGioi(o = {}) {
  const g = createContext({ quiet: true, codePath: o.codePath });
  require('vm').runInContext(`(function(){ var RD = Date, off = 0; class FD extends RD { constructor(...a){ if (a.length) super(...a); else super(RD.now() + off); } static now(){ return RD.now() + off; } }
    Date = FD; globalThis.__tien = function(ms){ off += ms; }; })()`, g);
  g.setup();
  const w = { g, now: () => g.Date.now() };
  w.xoaDem = () => { Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; }); g.__MEMO(); };
  w.tien = (ms) => { g.__tien(ms); g._clock.advance(ms); w.xoaDem(); };
  w.luc = (s) => w.tien(Date.parse(s.replace(' ', 'T') + ':00+07:00') - w.now());
  const mk = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  w.gvThu = (a, b) => { w.xoaDem(); return g.call(a, Object.assign({ token: ok(g.call('loginAdminPassword', { password: mk })).token }, b)); };
  w.gv = (a, b) => ok(w.gvThu(a, b));
  w.dat = (s) => w.gv('adminSaveSettings', { settings: s });
  w.dat(Object.assign({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG', CHO_NHOM: 'KHONG', CHO_LUYEN_TAP: 'CO' }, o.dat));
  const kho = K.install(g, { rows: Array.from({ length: 30 }, (_, i) => K.row({ phan: 1, cau: i + 1, dapAn: 'ABCD'[i % 4], nguon: 'Tự soạn', ch: 0, bai: 0 })), missingImages: 0 });
  let r; do r = w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc }); while (r.tiepTuc != null);
  const dap = Object.fromEntries(kho.rows.map((x) => [x[0], String(x[cotDA]).trim()]));
  w.a = { id: 'HS0001' };
  w.them = (ten, lop) => ({ id: w.gv('adminSaveStudent', { student: { hoTen: ten, lop: lop || '12A1', ngaySinh: '03/04/2008' } }).id });
  w.tok = (h) => ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token;
  w.thu = (a, b, h) => { w.xoaDem(); const tok = w.tok(h || w.a); g.__MEMO(); return g.call(a, Object.assign({ token: tok }, b)); };
  w.hs = (a, b, h) => ok(w.thu(a, b, h));
  /** Làm một đề tự tạo: n câu, sai k câu đầu, bỏ b câu cuối, ở lại phut phút (đề 10 phút). */
  w.lam = (h, { n = 6, sai = 0, bo = 0, phut = 5 } = {}) => {
    const s = w.hs('practiceStart', { kieu: 'TU_TAO', so: { TN: n }, phut: 10 }, h), ans = {};
    qids(s.attemptToken).forEach((m, i) => { if (i < n - bo) ans[i + 1] = i < sai ? (dap[m] === 'A' ? 'B' : 'A') : dap[m]; });
    w.tien(phut * 60e3);
    const than = { attemptToken: s.attemptToken, answers: ans };
    g._resetStats(); const kq = w.hs('submitExam', than, h);
    return { than, kq, st: J(g._stats) };
  };
  w.lich = (h) => w.hs('cuonLich', {}, h);
  w.luu = (b, h) => w.hs('cuonLichLuu', b, h);
  w.ngay = (th, h) => { const b = (w.lich(h).thang[th] || {}).hoc || 0; return Array.from({ length: 31 }, (_, i) => i + 1).filter((d) => (b >> (d - 1)) & 1); };
  w.ds = (n) => { if (!g._sheets[n]) return []; const d = g._sheets[n]._data(); return d.slice(1).map((x) => Object.fromEntries(d[0].map((c, i) => [c, x[i]]))); };
  w.hang = (h) => w.ds('ThanhTich').find((x) => x['Mã HS'] === (h || w.a).id);
  /** Đặt thẳng chuỗi và lịch học như dữ liệu đã có trên Sheet (hoc, the: danh sách ngày). */
  w.datLich = (h, hoc, the = [], so = 1) => { const row = g.xpRowOf_(h.id, true), s = g.xpState_(row, w.now()), l = {}; hoc.forEach((d) => { l[d] = 'h'; }); the.forEach((d) => { l[d] = 't'; }); s.ch.lich = l; s.ch.ngayHoc = hoc.slice().sort().pop() || ''; s.ch.so = so; g.xpSave_(h.id, row, s, w.now()); w.xoaDem(); };
  w.boCot = () => { const d = g._sheets.ThanhTich._data(), i = d[0].indexOf(COT); if (i >= 0) d.forEach((r) => r.splice(i, 1)); w.xoaDem(); };
  w.luc(o.luc || '2026-12-01 09:00');
  return w;
}
const to = (n, o) => Object.assign({ t: 'dem', g: 'oly', m: 'luc', d: 'khoanh', c: 'phich', n: Array.from({ length: n }, (_, i) => ['meo', 5 + i, 30, 12, 0]) }, o);
const cauDe = [1, 2, 3, 4].map((i) => ({ stt: i, loai: 'TN', phan: 1, noiDung: 'Câu ' + i, A: '1', B: '2', C: '3', D: '4', dapAn: 'A', diem: 1 }));
const moDe = (w, o) => w.gv('adminSaveExam', { exam: Object.assign({ tieuDe: 'Đề', trangThai: 'MO', thoiGian: 30, lop: '', hienLoiGiai: 'NGAY', soLanLam: 3 }, o), questions: cauDe }).id;
const nopDe = (w, h, id, phut = 15) => { const s = w.hs('startExam', { examId: id, mucTieu: '' }, h), a = {}; s.questions.forEach((q) => { a[q.stt] = 'A'; }); w.tien(phut * 60e3); return w.hs('submitExam', { attemptToken: s.attemptToken, answers: a }, h); };

console.log('Pha 23 — kiểm thử độc lập (máy chủ):');

t('TC-23.1: đề thầy giao, đề tự luyện trong cùng ngày và gửi lại đúng bài cũ (mạng chập) chỉ cho một nhãn', () => {
  const w = theGioi(), id = moDe(w), x0 = w.lich();
  nopDe(w, w.a, id); bang([w.ngay('2026-12'), w.lich().tong], [[1], x0.tong + 1]);
  const b = w.lam(w.a); w.hs('submitExam', b.than); w.hs('submitExam', b.than);
  bang([w.ngay('2026-12'), w.lich().tong], [[1], x0.tong + 1]);
});
t('TC-23.1: ngày tính theo giờ Việt Nam: nộp 23:58 ngày 31/12 và 00:03 ngày 01/01 thành hai ngày ở hai tờ', () => {
  const w = theGioi({ luc: '2026-12-31 23:53' });
  w.lam(w.a); bang(w.ngay('2026-12'), [31]);
  w.lam(w.a); const x = w.lich(); bang([w.ngay('2026-12'), w.ngay('2027-01'), x.homNay, x.tong], [[31], [1], '2027-01-01', 6]);
});
t('TC-23.2: bài bỏ quá nửa, nộp quá nhanh, sai hết đều không khoanh, không thêm nhãn', () => {
  const w = theGioi();
  w.lam(w.a, { bo: 4 }); w.lam(w.a, { phut: 1 }); w.lam(w.a, { sai: 6 });
  const x = w.lich(); bang([w.ngay('2026-12'), x.tong, x.chuoi.homNay], [[], 4, false]);
});
t('TC-23.3: đầu năm học tới giờ: ngày học của mọi tháng còn đủ, kể cả ngày 31, và đều tính nhãn', () => {
  const w = theGioi({ luc: '2026-08-31 09:00' }), moi = ['2026-08-31', '2026-09-01', '2026-10-31', '2026-12-15', '2027-01-31', '2027-03-10', '2027-05-20'];
  moi.forEach((d) => { w.luc(d + ' 09:00'); w.lam(w.a); });
  const x = w.lich(), thay = []; Object.keys(x.thang).forEach((th) => w.ngay(th).forEach((d) => thay.push(`${th}-${String(d).padStart(2, '0')}`)));
  bang([thay, x.dau, x.tong], [moi, '2026-08', 4 + moi.length]);
});
t('TC-23.4: Sheet đang chạy chưa có cột mới, em nghỉ 60 ngày sau khi lên 1.24.0 rồi mới học lại: ngày cũ không mất', () => {
  const w = theGioi({ luc: '2026-10-12 09:00' });
  w.datLich(w.a, ['2026-10-01', '2026-10-05', '2026-10-11'], ['2026-10-08']); w.boCot();
  bang([w.ngay('2026-10'), w.lich().tong], [[1, 5, 11], 7], 'mới chỉ mở xem');
  w.luc('2026-12-11 09:00'); w.lam(w.a);
  bang([w.ngay('2026-10'), w.ngay('2026-12'), w.lich().tong], [[1, 5, 11], [11], 8]);
  w.luc('2026-12-12 09:00'); w.lam(w.a); bang([w.ngay('2026-10'), w.lich().tong], [[1, 5, 11], 9], 'lần nộp sau không cộng đôi');
});
t('TC-23.5: XP mốc 5, 10, 15 đúng +20, +30, +50, mỗi mốc một lần; tranh mở đúng bậc; ngày dùng thẻ không tính là dấu', () => {
  const w = theGioi({ dat: { THU_THACH_NGAY: '15' } }), bac = [];
  for (let i = 1; i <= 16; i++) { w.luc(`2026-12-${String(i).padStart(2, '0')} 09:00`); w.lam(w.a); const x = w.lich(); bac.push(x.mo + '/' + x.thang['2026-12'].dat); }
  bang(bac, ['0/0', '0/0', '0/0', '0/0', '1/0', '1/0', '1/0', '1/0', '1/0', '2/0', '2/0', '2/0', '2/0', '2/0', '3/1', '3/1']);
  const xp = w.ds('NhatKyXP').filter((x) => x['Mã HS'] === 'HS0001' && Object.values(x).includes('THANG_MOC')).map((x) => x.XP); bang(xp, [20, 30, 50]);
  bang(w.lich().xp, [20, 30, 50]);
  const v = theGioi({ luc: '2026-12-10 09:00', dat: { THU_THACH_NGAY: '15' } });
  v.datLich(v.a, ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'], ['2026-12-07', '2026-12-08']); bang([v.lich().mo, v.ngay('2026-12')], [0, [1, 2, 3, 4]]);
});
t('TC-23.5: tháng nghỉ gần hết không có mốc, không ĐẠT, không mở tranh; tháng nghỉ một phần thì mốc thấp hơn', () => {
  const w = theGioi({ luc: '2027-02-27 09:00' });
  w.dat({ CHUOI_NGAY_NGHI: '01/02/2027-26/02/2027' }); w.lam(w.a); w.luc('2027-02-28 09:00'); w.lam(w.a);
  let x = w.lich(); bang([x.thang['2027-02'].muc, x.thang['2027-02'].moc, x.thang['2027-02'].dat, x.mo, w.ngay('2027-02')], [0, [], 0, 0, [27, 28]]);
  w.dat({ CHUOI_NGAY_NGHI: '03/02/2027-12/02/2027' }); x = w.lich().thang['2027-02'];
  bang([x.muc, x.moc, x.giam, x.nghi], [14, [5, 10, 14], 1, Array.from({ length: 10 }, (_, i) => 1 << (i + 2)).reduce((a, b) => a | b)]);
});
t('TC-23.6: mọi mã tranh, giấy, mực, dấu, chữ, nhãn trong giao diện đều được máy chủ giữ nguyên', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'cuon-lich.js'), 'utf8'), g = theGioi().g;
  const khoa = (ten) => { const i = src.search(new RegExp('const ' + ten + '\\s*=\\s*\\{')); assert.ok(i > 0, 'không thấy bảng ' + ten); let k = src.indexOf('{', i), s = 0, j = k; do { const c = src[j]; if (c === '{') s++; if (c === '}') s--; j++; } while (s); return src.slice(k + 1, j - 1).match(/(^|[\n,{])\s*([a-z]+):(?=\[|\{|[`'"])/g).map((x) => x.replace(/[^a-z]/g, '')); };
  bang(khoa('N').sort(), J(g.CL_NHAN).sort()); assert.strictEqual(g.CL_NHAN.length, 20);
  const w = theGioi(); w.dat({ THU_THACH_NGAY: '3' }); w.datLich(w.a, ['2026-12-01', '2026-11-30', '2026-11-29', '2026-11-28']);
  J(g.CL_TRANH).forEach((v, i) => bang(w.luu({ thang: '2026-12', to: to(0, { t: v, g: g.CL_GIAY[i % 6], m: g.CL_MAU[i % 4], d: g.CL_DAU[i % 4], c: g.CL_CHU[i % 4] }) }).to, to(0, { t: v, g: g.CL_GIAY[i % 6], m: g.CL_MAU[i % 4], d: g.CL_DAU[i % 4], c: g.CL_CHU[i % 4] })));
});
t('TC-23.7: ghi chú đúng 24 ký tự có dấu (cả kiểu gõ dấu rời), 24 biểu tượng giữ trọn; 25 thì cắt còn 24', () => {
  const w = theGioi(), s24 = 'Ôn tập chương Khí lí tưở'; assert.strictEqual(Array.from(s24).length, 24);
  const g = w.luu({ ghi: { '2026-12-10': s24, '2026-12-11': s24.normalize('NFD'), '2026-12-12': '🚀'.repeat(24), '2026-12-13': s24 + 'n', '2026-12-14': '🚀'.repeat(25) } }).ghi;
  bang(g, { '2026-12-10': s24, '2026-12-11': s24, '2026-12-12': '🚀'.repeat(24), '2026-12-13': s24, '2026-12-14': '🚀'.repeat(24) });
  bang(w.lich().ghi, g);
});
t('TC-23.7: ghi chú bắt đầu bằng = + - @ và dấu nháy không thành công thức trong ô Sheet, đọc lại đúng chữ', () => {
  const w = theGioi(), g = { '2026-12-10': '=1+1', '2026-12-11': '+84', '2026-12-12': '-5 điểm', '2026-12-13': '@thầy', '2026-12-14': "'a\"b\\" };
  w.luu({ ghi: g }); bang(w.lich().ghi, g);
  w.g._sheets.CuonLich._data().slice(1).forEach((r) => r.forEach((o) => assert.ok(!/^[=+\-@']/.test(String(o)), 'ô bắt đầu bằng ký tự công thức: ' + o)));
});
t('TC-23.7: gửi 60 nhãn khi có thừa nhãn thì tờ chỉ giữ 40; nhãn vượt số đang có bị bỏ; sửa tờ này không phá tờ kia', () => {
  const w = theGioi({ luc: '2026-12-31 09:00' });
  w.g.withLock_(() => { const r = w.g.xpRowOf_('HS0001', true), s = w.g.xpState_(r, w.now()); s.cl.th = { '2026-11': (1 << 30) - 1, '2026-12': (1 << 30) - 1 }; s.clDoi = true; w.g.xpSave_('HS0001', r, s, w.now()); });
  const r = w.luu({ thang: '2026-12', to: to(60) }); bang([r.to.n.length, r.tong], [40, 64]);
  const s = w.luu({ thang: '2027-01', to: to(40) }); bang([s.to.n.length, s.boNhan], [24, 16]);
  bang(w.lich().to['2026-12'].n.length, 40);
});
t('TC-23.7: tranh chưa mở, kiểu dữ liệu lạ, gói cỡ lớn: không lỗi lạ, không lưu bậy, ghi chú cũ còn', () => {
  const w = theGioi(); w.luu({ ghi: { '2026-12-09': 'cũ' } });
  assert.notStrictEqual(w.luu({ thang: '2026-12', to: to(0, { t: 'cucquang' }) }).to.t, 'cucquang');
  [{ thang: '2026-12', to: 'x' }, { thang: '2026-12', to: [] }, { to: null, ghi: [] }, { ghi: 'abc' }, { thang: ['2026-12'], to: to(1) }, { thang: '2026-12', to: { n: 'x'.repeat(200000) } }, {}].forEach((b) => { const r = w.thu('cuonLichLuu', b); if (!r.ok) assert.ok(!/undefined|is not|Cannot|TypeError/.test(r.error), r.error); });
  assert.match(loi(w.thu('cuonLichLuu', { ghi: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, 'x'])) })), /Quá nhiều/);
  const x = w.lich(); bang(x.ghi, { '2026-12-09': 'cũ' }); assert.ok(!x.to['2026-12'] || x.to['2026-12'].n.length <= 4);
});
t('TC-23.7: ô JSON trên Sheet bị hỏng (thầy lỡ sửa tay): trang vẫn mở được, nộp bài vẫn có dấu', () => {
  const w = theGioi(); w.luu({ thang: '2026-12', to: to(1), ghi: { '2026-12-09': 'a' } }); w.lam(w.a);
  const d = w.g._sheets.CuonLich._data(); d[1][1] = '{hỏng'; d[1][2] = '[1,2'; const h = w.g._sheets.ThanhTich._data(), i = h[0].indexOf(COT); h.find((r) => r[0] === 'HS0001')[i] = 'null'; w.xoaDem();
  const x = w.lich(); bang([x.to, x.ghi, w.ngay('2026-12')], [{}, {}, [1]]);
  w.luc('2026-12-02 09:00'); w.lam(w.a); bang(w.ngay('2026-12'), [1, 2]);
});
t('TC-23.8: quét mọi lời gọi chỉ đọc của bạn cùng lớp, cùng nhóm và của thầy: không lời gọi nào trả ghi chú', () => {
  const w = theGioi({ dat: { CHO_NHOM: 'CO', CHO_HUY_HIEU: 'CO', BAT_SO_TAY: 'CO' } }), b = w.them('Bạn Cùng Lớp'); w.lam(w.a); w.lam(b); w.gv('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: ['HS0001', b.id] });
  w.luu({ thang: '2026-12', to: to(1), ghi: { '2026-12-09': 'BIMATRIENG' } });
  const thamSo = { studentId: 'HS0001', id: 'HS0001', sid: 'HS0001', hs: 'HS0001', lop: '12A1', examId: 'DEMAU', thang: '2026-12' }, ten = Object.keys(w.g.__ROUTES); let n = 0, chay = 0;
  ten.filter((a) => !/Delete|Xoa|Luu$|^adminSave|Import|Roi$|login|Start|submit/.test(a)).forEach((a) => { const r = /^admin/.test(a) ? w.gvThu(a, thamSo) : w.thu(a, thamSo, b); n++; if (r.ok) chay++; assert.ok(!JSON.stringify(r).includes('BIMATRIENG'), a + ' lộ ghi chú'); });
  assert.ok(n > 60 && chay > 25, `chỉ gọi được ${chay}/${n}`); assert.ok(JSON.stringify(w.lich()).includes('BIMATRIENG'));
  assert.ok(!w.thu('cuonLichLuu', { studentId: 'HS0001', ghi: { '2026-12-09': 'phá' } }, b).data.to); bang(w.lich().ghi, { '2026-12-09': 'BIMATRIENG' }, 'gửi kèm mã bạn không sửa được lịch bạn');
  bang(Object.keys(w.g._sheets).filter((s) => JSON.stringify(w.g._sheets[s]._data()).includes('BIMATRIENG')), ['CuonLich']);
});
t('TC-23.10: hai kỳ thi của khối: hiện đúng ngày, tờ cuối là tháng thi; khối khác không thấy; khối chưa khai thì tới tháng 5', () => {
  const w = theGioi(), k11 = w.them('Em Khối Mười Một', '11A1');
  w.gv('adminKyThi', { op: 'luu', ky: { ten: 'Thi tốt nghiệp', ngay: '11/06/2027', lop: '12', soNgay: '' } }); w.gv('adminKyThi', { op: 'luu', ky: { ten: 'Khảo sát', ngay: '20/01/2027', lop: '12A1', soNgay: '' } });
  const a = w.lich(), b = w.lich(k11); bang([a.cuoi, a.han.filter((h) => h.loai === 'THI').map((h) => [h.ngay, h.ten])], ['2027-06', [['2027-01-20', 'Khảo sát'], ['2027-06-11', 'Thi tốt nghiệp']]]);
  bang([b.cuoi, b.han.filter((h) => h.loai === 'THI')], ['2027-05', []]);
});
t('TC-23.10: đề nộp rồi được đánh dấu xong, đề bạn khác nộp thì không; hạn 23:59 vẫn là ngày đó', () => {
  const w = theGioi(), b = w.them('Bạn'), id = moDe(w, { tieuDe: 'Đề 23:59', ketThuc: '09/12/2026 23:59' }); nopDe(w, b, id);
  let h = w.lich().han.find((x) => x.id === id); bang([h.ngay, h.xong], ['2026-12-09', 0]); nopDe(w, w.a, id); h = w.lich().han.find((x) => x.id === id); bang([h.ngay, h.xong], ['2026-12-09', 1]);
  assert.ok(!JSON.stringify(w.lich().han).includes('dapAn'));
});
t('Mục 5: các tờ lịch: em mới là tháng này; tháng sau sửa được, tháng sau nữa không; sang năm học mới bắt đầu lại nhưng nhãn còn', () => {
  const w = theGioi({ luc: '2027-05-10 09:00' }); w.lam(w.a); let x = w.lich(); bang([x.dau, x.sua, x.cuoi], ['2027-05', '2027-05', '2027-05']);
  loi(w.thu('cuonLichLuu', { thang: '2027-06', to: to(1) }));
  w.luu({ thang: '2027-05', to: to(3) }); w.luc('2027-09-03 09:00'); x = w.lich(); bang([x.dau, x.sua, x.cuoi, x.tong], ['2027-09', '2027-10', '2028-05', 5]);
  bang(w.luu({ thang: '2027-09', to: to(5) }).to.n.length, 5);
});
t('TC-23.11: tắt Thử thách: dấu, nhãn, bậc tranh theo ngày học vẫn chạy, không XP mốc', () => {
  const w = theGioi({ dat: { CHO_THU_THACH: 'KHONG', THU_THACH_NGAY: '6' } });
  for (let i = 1; i <= 6; i++) { w.luc(`2026-12-0${i} 09:00`); w.lam(w.a); }
  const x = w.lich(); bang([x.mo, x.xp, x.tt, x.tong, x.thang['2026-12'].dat], [3, null, null, 10, 1]);
  assert.strictEqual(w.ds('NhatKyXP').filter((r) => Object.values(r).includes('THANG_MOC')).length, 0);
});
t('TC-23.12: lớp đạt mốc khi em không online: mở Lịch là nhận +XP một lần, có moiNhan; mở lại hay mở trang chủ không cộng thêm', () => {
  const w = theGioi(), b = w.them('Bạn'); const id = w.gv('adminThuThachLuu', { tc: { lop: '12A1', loai: 'BAI', muc: 10, den: '14/12/2026', loiHua: 'Chữa đề' } }).id;
  const gop = (h, n) => { const r = w.g.xpRowOf_(h.id, true), s = w.g.xpState_(r, w.now()); s.tt.gop[id] = [n]; s.ttDoi = true; w.g.xpSave_(h.id, r, s, w.now()); w.xoaDem(); };
  gop(w.a, 6); bang(w.lich().tt.lop.tt, 'MO'); gop(b, 3); w.lam(b);
  const xp0 = +(w.hang() || {})['Tổng XP'] || w.g.xpState_(w.g.xpRowOf_('HS0001', true), w.now()).xp, x = w.lich();
  bang([x.tt.lop.tt, !!x.tt.lop.daNhan, x.tt.lop.loiHua], ['DAT', true, 'Chữa đề']); assert.ok(x.tt.moiNhan, 'thiếu moiNhan');
  const xp1 = w.g.xpState_(w.g.xpRowOf_('HS0001', true), w.now()).xp; bang(xp1 - xp0, x.tt.lop.xp); assert.ok(x.tt.lop.xp > 0);
  const y = w.lich(); w.hs('xpMe', {}); assert.ok(!y.tt.moiNhan); bang(w.g.xpState_(w.g.xpRowOf_('HS0001', true), w.now()).xp, xp1);
});
t('TC-23.13: lời lưu khác chen vào ngay trước khi lấy khóa (máy khác của em, bạn khác, bạn vừa bị xóa): không mất gì', () => {
  const w = theGioi(), b = w.them('Bạn'), c = w.them('Bạn Xóa'); w.luu({ ghi: { '2026-12-09': 'c' } }, c); w.luu({ thang: '2026-12', to: to(1) });
  const chen = (viec) => { const cu = w.g.withLock_; let xong = false; w.g.withLock_ = (fn, ms) => { if (!xong) { xong = true; const m = w.g.MEMO_; viec(); w.g.MEMO_ = m; } return cu(fn, ms); }; return () => { w.g.withLock_ = cu; assert.ok(xong, 'không chen được'); }; };
  let bo = chen(() => { w.luu({ thang: '2027-01', to: to(2), ghi: { '2027-01-05': 'máy hai' } }); w.luu({ thang: '2026-12', to: to(3) }, b); w.gv('adminDeleteStudent', { id: c.id }); });
  w.luu({ ghi: { '2026-12-20': 'máy một' } }); bo();
  const x = w.lich(); bang([x.to['2026-12'].n.length, x.to['2027-01'].n.length, x.ghi], [1, 2, { '2027-01-05': 'máy hai', '2026-12-20': 'máy một' }]);
  bang(w.lich(b).to['2026-12'].n.length, 3); bang(w.ds('CuonLich').map((r) => r['Mã HS']).sort(), ['HS0001', b.id].sort());
  bo = chen(() => { w.luu({ thang: '2027-01', to: to(4) }, b); }); const r = w.luu({ thang: '2027-01', to: to(4) }, b); bo(); assert.strictEqual(r.to.n.length, 1, 'tổng nhãn không vượt số em có');
});
t('TC-23.13: 30 em lưu xen kẽ 3 lượt: mỗi em đúng một hàng, đúng dữ liệu của mình', () => {
  const w = theGioi(), em = Array.from({ length: 30 }, (_, i) => w.them('Em ' + i));
  for (let v = 0; v < 3; v++) em.forEach((h, i) => w.luu(v % 2 ? { ghi: { '2026-12-15': 'em' + i } } : { thang: v ? '2027-01' : '2026-12', to: to(1 + i % 2, { m: ['luc', 'lam', 'cam', 'tim'][i % 4] }) }, h));
  assert.strictEqual(w.ds('CuonLich').length, 30); em.forEach((h, i) => { const x = w.lich(h); bang([x.to['2026-12'].n.length, x.to['2027-01'].m, x.ghi['2026-12-15']], [1 + i % 2, ['luc', 'lam', 'cam', 'tim'][i % 4], 'em' + i]); });
});
t('TC-23.15: nộp bài: số lần đọc, ghi trang tính và gọi đệm bằng bản 1.23.0; không đụng trang CuonLich', () => {
  const f = path.join(os.tmpdir(), 'vlsn-code-1230-' + process.pid + '.gs'); // cfe9b63 = bản gộp cuối còn 1.23.0 trên main
  fs.writeFileSync(f, execFileSync('git', ['show', 'cfe9b63:apps-script/Code.gs'], { cwd: path.join(__dirname, '..'), maxBuffer: 5e7 }));
  try {
    const do1 = (codePath) => { const w = theGioi({ codePath }), id = moDe(w), ra = []; for (let i = 1; i <= 3; i++) { w.luc(`2026-12-0${i} 09:00`); ra.push(w.lam(w.a, { n: 30 }).st); } // làm đủ 30 câu của kho để số vùng đọc không đổi theo câu rút ngẫu nhiên
      w.g._resetStats(); nopDe(w, w.a, id); ra.push(J(w.g._stats)); return { v: w.g.APP_VERSION, ra: ra.map((s) => ({ doc: s.reads, vung: s.ranges, ghi: s.writes, dem: s.cacheCalls })) }; };
    const cu = do1(f), moi = do1(); bang([cu.v, moi.v], ['1.23.0', '1.24.0']); bang(moi.ra, cu.ra); assert.ok(!JSON.stringify(moi.ra).includes('CuonLich') && Object.keys(moi.ra[0].ghi).length > 0);
  } finally { fs.unlinkSync(f); }
});
t('TC-23.16: xóa em giữa danh sách: hàng CuonLich đúng em đó mất, các em sau vẫn lưu tiếp đúng hàng', () => {
  const w = theGioi(), em = [w.a, w.them('B'), w.them('C'), w.them('D')]; em.forEach((h) => w.luu({ ghi: { '2026-12-15': h.id } }, h)); w.gv('adminDeleteStudent', { id: em[1].id });
  w.luu({ ghi: { '2026-12-16': 'thêm' } }, em[3]); bang(w.ds('CuonLich').map((r) => [r['Mã HS'], Object.keys(JSON.parse(r['Ghi chú (JSON)'])).length]), [[em[0].id, 1], [em[2].id, 1], [em[3].id, 2]]);
  const moi = w.them('Em Mới'); bang([w.lich(moi).ghi, w.lich(moi).to], [{}, {}]);
  const e2 = w.them('Chưa Có Lịch'); w.gv('adminDeleteStudent', { id: e2.id });
});

console.log(`\n${dat} bài đạt`);
