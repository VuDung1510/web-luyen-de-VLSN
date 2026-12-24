// Test Pha 12 (người làm) — Chuỗi ngày học + danh sách Cần nhắc, phần máy chủ. node tests/pha12.test.js
// Dữ liệu tự soạn ("Câu thử", kho giả tests/fixtures/kho-gia.js), không chứa nội dung đề/kho thật, không có PIN thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 6).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const payload = (tok) => JSON.parse(b64(tok.split('.')[0]));
const H = K.HEADER;
const col = (name) => H.indexOf(name);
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

function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  // Các ca tua đồng hồ tới vài giờ: bắt đầu từ 8 giờ sáng (giờ Việt Nam) để không vắt qua nửa đêm giữa chừng.
  const vn = new Date(g.Date.now() + 7 * 3600e3), phutNay = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  g._tua(((8 * 60 - phutNay + 1440) % 1440) * 60000);
  g.setup();
  const w = { g };
  w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); }; // đăng nhập lại: phiên hết hạn khi tua ngày
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: opts.nv ? 'CO' : 'KHONG' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B'), tn(7, 'C'), tn(8, 'D')];
  w.makeExam = (tieuDe) => ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: tieuDe || 'Đề Pha 12', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, questions: w.qs })).id;
  w.exam = (eid, o = {}, tok) => {
    const n = o.n == null ? 8 : o.n, dung = o.dung == null ? n : o.dung;
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, tok));
    const ans = {};
    s.questions.forEach((q, i) => {
      if (i >= n) return;
      const d = w.qs[q.stt - 1].dapAn;
      ans[q.stt] = i < dung ? d : (d === 'A' ? 'B' : 'A');
    });
    g._tua((o.phut == null ? 12 : o.phut) * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, tok));
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = (sid) => w.table('ThanhTich').find((r) => r['Mã HS'] === (sid || 'HS0001')) || null;
  w.st = (sid) => g.findStudent_(sid || 'HS0001');
  w.now = () => g.Date.now();
  w.today = () => g.dayOf_(w.now());
  /** Sang ngày mới (01:00 giờ VN). */
  w.next = (n = 1) => { for (let i = 0; i < n; i++) { const now = w.now(); const vn = new Date(now + 7 * 3600e3); const toMid = DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 60 * 60e3); } clearCache(g); };
  /** Tới thứ `dow` gần nhất phía sau (1 = thứ Hai … 0 = Chủ nhật), 01:00 giờ VN. */
  w.toDow = (dow) => { do w.next(); while (new Date(w.now() + 7 * 3600e3).getUTCDay() !== dow); };
  w.ch = (sid) => { const r = w.tt(sid); return r ? g.chuoiParse_(g.xpRowOf_(sid || 'HS0001', true)) : null; };
  /** Ghi thẳng phần chuỗi của một em (dựng tình huống). */
  w.setCh = (sid, ch, extra) => {
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    s.ch = Object.assign(g.chuoiParse_(null), ch);
    Object.assign(s, extra || {});
    g.xpSave_(sid, row, s, now); clearCache(g);
  };
  return w;
}
const vnDate = (d) => d.split('-').reverse().join('/');
const add = (g, d, n) => g.nvAddDays_(d, n);
const J = (x) => JSON.parse(JSON.stringify(x));

console.log('Pha 12 — Chuỗi ngày + Cần nhắc (máy chủ):');

t('Cấu hình: features có "chuoi", 7 cột cuối ThanhTich, trang LoiNhac, 4 cài đặt mặc định, phiên bản 1.13.x', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('chuoi'));
  assert.match(p.version, /^1\.(1[3-9]|2\d)\./);
  const h = w.g._sheets.ThanhTich._data()[0];
  assert.deepStrictEqual(h.slice(-17, -9), ['Nhiệm vụ (JSON)', 'Chuỗi hiện tại', 'Kỷ lục chuỗi', 'Ngày học cuối', 'Lịch học (JSON)', 'Thẻ giữ lửa còn', 'Tuần đã phát thẻ', 'Chuỗi vừa tắt lửa (JSON)']);
  assert.deepStrictEqual(w.g._sheets.LoiNhac._data()[0], ['Mã', 'Lúc gửi', 'Mã HS', 'Mã lý do', 'Lời nhắc', 'Kênh', 'Lúc em bấm ×']);
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.strictEqual(cd.CHUOI_NGAY_NGHI, '');
  assert.strictEqual(cd.NHAC_SAU_NGAY, '3');
  assert.strictEqual(cd.NHAC_XP_TUAN, '50');
  assert.strictEqual(cd.NHAC_MAT_CHUOI, '5');
  const s = ok(w.g.call('adminGetSettings', { token: w.tTok })).map((x) => x.khoa);
  ['CHUOI_NGAY_NGHI', 'NHAC_SAU_NGAY', 'NHAC_XP_TUAN', 'NHAC_MAT_CHUOI'].forEach((k) => assert.ok(s.includes(k), k));
});

t('TC-12.1 bài thi nghiêm túc đầu tiên → chuoi 1, ngayHoc hôm nay, lịch có h, 1 thẻ; xp.chuoi.moi = true, so = 1', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid);
  assert.ok(r.xp && r.xp.chuoi, 'có xp.chuoi');
  assert.strictEqual(r.xp.chuoi.moi, true);
  assert.strictEqual(r.xp.chuoi.so, 1);
  const tt = w.tt();
  assert.strictEqual(String(tt['Chuỗi hiện tại']), '1');
  assert.strictEqual(tt['Ngày học cuối'], w.today());
  assert.strictEqual(JSON.parse(tt['Lịch học (JSON)'])[w.today()], 'h');
  assert.strictEqual(String(tt['Thẻ giữ lửa còn']), '1');
  assert.strictEqual(tt['Tuần đã phát thẻ'], w.g.xpWeek_(w.now()));
});

t('TC-12.2 bài nghiêm túc thứ hai cùng ngày → chuỗi không đổi, kết quả không có dòng chuỗi', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid);
  const r = w.exam(eid);
  assert.ok(r.xp);
  assert.strictEqual(r.xp.chuoi, undefined);
  assert.strictEqual(String(w.tt()['Chuỗi hiện tại']), '1');
});

t('TC-12.3 học 3 ngày liền → chuoi 3, kỷ lục 3', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid); w.next();
  w.exam(eid); w.next();
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 3);
  assert.strictEqual(r.xp.chuoi.truoc, 2);
  const c = w.ch();
  assert.strictEqual(c.so, 3); assert.strictEqual(c.max, 3);
});

t('TC-12.4 học, lỡ 2 ngày, học → chuoi 2, không dùng thẻ', () => {
  const w = world();
  const eid = w.makeExam();
  w.toDow(2); // thứ Ba: lỡ Tư, Năm, học thứ Sáu (không qua thứ Hai)
  w.exam(eid); w.next(3);
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 2);
  assert.strictEqual(r.xp.chuoi.dungThe, 0);
  assert.strictEqual(w.ch().the, 1);
});

t('TC-12.5 học, lỡ 3 ngày (có 1 thẻ), học → chuoi 2, hết thẻ, ngày lỡ thứ 3 ghi t, dungThe 1', () => {
  const w = world();
  const eid = w.makeExam();
  w.toDow(2);
  w.exam(eid);
  const d0 = w.today();
  w.next(4);
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 2);
  assert.strictEqual(r.xp.chuoi.dungThe, 1);
  assert.strictEqual(r.xp.chuoi.theCon, 0);
  const c = w.ch();
  assert.strictEqual(c.the, 0);
  assert.strictEqual(c.lich[add(w.g, d0, 3)], 't');
  assert.strictEqual(c.lich[add(w.g, d0, 1)], undefined);
});

t('TC-12.6 học 2 ngày, lỡ 4 ngày khi chỉ có 1 thẻ → khép: chuoi 1, chuoiMat.so = 2, kỷ lục giữ', () => {
  const w = world();
  const eid = w.makeExam();
  w.toDow(1); // thứ Hai, thứ Ba học; lỡ Tư–Bảy; học Chủ nhật
  w.exam(eid); w.next(); w.exam(eid);
  const d1 = w.today();
  w.next(5);
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 1);
  assert.strictEqual(r.xp.chuoi.khepCu, 2);
  const c = w.ch();
  assert.strictEqual(c.so, 1);
  assert.strictEqual(c.max, 2);
  assert.deepStrictEqual(J(c.mat), { so: 2, ngay: add(w.g, d1, 4) });
  assert.strictEqual(c.the, 1, 'không dùng thẻ khi khép');
});

t('TC-12.7 phát thẻ: qua 1 thứ Hai +1; qua 3 thứ Hai vẫn tối đa 2; lần đầu = 1', () => {
  const w = world();
  const g = w.g, now = w.now(), wk = g.xpWeek_(now);
  const c0 = g.chuoiParse_(null); g.chuoiPhat_(c0, now);
  assert.strictEqual(c0.the, 1); assert.strictEqual(c0.tuanThe, wk);
  const c1 = Object.assign(g.chuoiParse_(null), { the: 0, tuanThe: add(g, wk, -7) }); g.chuoiPhat_(c1, now);
  assert.strictEqual(c1.the, 1);
  const c3 = Object.assign(g.chuoiParse_(null), { the: 0, tuanThe: add(g, wk, -21) }); g.chuoiPhat_(c3, now);
  assert.strictEqual(c3.the, 2);
  const c4 = Object.assign(g.chuoiParse_(null), { the: 2, tuanThe: wk }); g.chuoiPhat_(c4, now);
  assert.strictEqual(c4.the, 2);
});

t('TC-12.8 ngày nghỉ chung: học, nghỉ 5 ngày (ngày nghỉ chung), học → chuoi + 1, không dùng thẻ; giá trị sai bị bỏ qua / báo khi lưu', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid);
  const d0 = w.today();
  w.set({ CHUOI_NGAY_NGHI: vnDate(add(w.g, d0, 1)) + '-' + vnDate(add(w.g, d0, 5)) });
  w.next(6);
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 2);
  assert.strictEqual(r.xp.chuoi.dungThe, 0);
  const p = w.g.chuoiNghiParse_('abc, 31/02/2027, 01/01/2027; 05/02/2027 - 07/02/2027');
  assert.deepStrictEqual(J(p.sai), ['abc', '31/02/2027']);
  assert.deepStrictEqual(Object.keys(p.set).sort(), ['2027-01-01', '2027-02-05', '2027-02-06', '2027-02-07']);
  w.tTok = ok(w.g.call('loginAdminPassword', { password: pwOf(w.g) })).token; // phiên quản trị hết hạn sau khi tua ngày
  const e = err(w.g.call('adminSaveSettings', { token: w.tTok, settings: { CHUOI_NGAY_NGHI: 'abc, 20/11/2026' } }));
  assert.match(e, /không hiểu: abc/i);
  // giá trị sai lỡ nằm trong Sheet (giáo viên sửa tay) → đọc vẫn được, không lỗi
  const cd = w.g._sheets.CaiDat._data(); cd.find((x) => x[0] === 'CHUOI_NGAY_NGHI')[1] = 'abc, 31/02/2027';
  clearCache(w.g);
  assert.ok(ok(w.call('xpMe')).chuoi);
});

t('TC-12.9 không nghiêm túc → không tính; lượt 3 cùng đề → tính; hết lượt luyện / chạm trần → vẫn tính', () => {
  const w = world();
  const eid = w.makeExam();
  const r0 = w.exam(eid, { n: 3 }); // 3/8 câu
  assert.strictEqual(r0.xp.chuoi, undefined);
  assert.ok(!w.ch() || !w.ch().ngayHoc, 'chưa có hàng hoặc chưa có chuỗi'); // Pha 14: hàng có thể đã có cột huy hiệu
  const r1 = w.exam(eid, { phut: 2 }); // < 1/3 thời gian
  assert.strictEqual(r1.xp.chuoi, undefined);
  w.exam(eid); w.exam(eid); // lượt 3, 4: hôm nay đã học (lượt 3 là bài nghiêm túc đầu tiên)
  assert.strictEqual(w.ch().so, 1);
  w.next();
  const r3 = w.exam(eid); // lượt 5: không XP nhưng là ngày học
  assert.strictEqual(r3.xp.lyDo, 'HET_LUOT_DE');
  assert.strictEqual(r3.xp.chuoi.so, 2);
  // hết lượt XP luyện + chạm trần: gọi thẳng như xpForPractice_ (bài nghiêm túc → hoc)
  w.next();
  const g = w.g, now = w.now(), row = g.xpRowOf_('HS0001', true), s = g.xpState_(row, now);
  s.dem.LUYEN = 5; s.xpNgay = 250; g.xpSave_('HS0001', row, s, now); clearCache(g);
  const out = g.xpAward_(w.st(), [{ ma: 'LUYEN', nguon: 'x' }], now, { hoc: true });
  assert.deepStrictEqual(J(out.hetLuot), ['LUYEN']);
  assert.strictEqual(out.chuoi.so, 3);
});

t('TC-12.9b đề luyện nghiêm túc là ngày học; đúng < 1/3 cần ≥ 80% câu và ≥ 1/2 thời gian; không câu khen (thầy chốt 10/12)', () => {
  const w = world();
  const g = w.g;
  const k = K.install(g, {});
  w.set({ CHO_LUYEN_TAP: 'CO' });
  let r;
  do { r = ok(g.call('adminPracticeSync', { token: w.tTok, mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  const byMa = Object.fromEntries(k.rows.map((x) => [x[0], x]));
  const right = (ma) => String(byMa[ma][col('Đáp án')]).trim();
  const run = (fn, phut = 4) => {
    const s = ok(w.call('practiceStart', { kieu: 'TU_TAO', so: { TN: 5 }, phut: 10 }));
    const q = payload(s.attemptToken).qids;
    const ans = {}; q.forEach((m, i) => { ans[i + 1] = fn(m, i); });
    g._tua(phut * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  };
  // bấm bừa: đủ nửa số câu + 1/3 thời gian nhưng đúng < 1/3 và chỉ 4/10 phút → chưa tính, có lý do, không câu khen
  const sai = (m) => (right(m) === 'A' ? 'B' : 'A'), dung1 = (m, i) => (i ? sai(m) : right(m));
  const bua = run(dung1);
  assert.strictEqual(bua.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(bua.xp.chuoi, undefined, 'bấm bừa không giữ chuỗi');
  assert.deepStrictEqual(J(bua.xp.chuoiKhong), { cau: 4, phut: 5 });
  assert.ok(!bua.xp.tinhHuong && !(bua.xp.thoai && bua.xp.thoai.LUYEN_XONG), 'không câu khen');
  // làm thật nhưng sai nhiều: đủ câu, ở lại 6/10 phút → tính ngày học (soát N-1)
  // sai hết: đủ câu, đủ giờ vẫn chưa tính, ghi rõ cần gì (thầy chốt 24/12/2026)
  const het = run(sai, 6);
  assert.strictEqual(het.xp.chuoi, undefined);
  assert.deepStrictEqual(J(het.xp.chuoiSai), { cau: 4, phut: 5 });
  assert.strictEqual(het.xp.chuoiKhong, undefined);
  const bad = run(dung1, 6);
  assert.strictEqual(bad.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(bad.xp.chuoi.so, 1);
  assert.strictEqual(bad.xp.chuoiKhong, undefined);
  const good = run((m) => right(m));
  assert.strictEqual(good.xp.chuoi, undefined, 'bài thứ hai trong ngày');
});

t('TC-12.10 chỉ phân loại lỗi / ghi chú (GHI_CHU) → không tính ngày học', () => {
  const w = world();
  const out = w.g.xpAward_(w.st(), [{ ma: 'GHI_CHU', nguon: 'k1', loai: 'TINH_TOAN' }], w.now());
  assert.ok(out && out.cong.length);
  assert.strictEqual(out.chuoi, null);
  assert.strictEqual(w.ch().ngayHoc, '');
  assert.strictEqual(w.tt()['Ngày học cuối'] || '', '');
});

t('TC-12.11 ranh giới giờ VN: 23:59 và 00:01 là hai ngày học; 06:00 VN (23:00 UTC hôm trước) tính đúng ngày VN', () => {
  const w = world();
  const g = w.g, st = w.st();
  const base = Date.UTC(2027, 0, 5, 16, 59); // 05/01/2027 23:59 giờ VN
  const a = g.xpAward_(st, [], base, { hoc: true });
  const b = g.xpAward_(st, [], base + 2 * 60e3, { hoc: true }); // 06/01 00:01 VN
  assert.strictEqual(a.chuoi.so, 1); assert.strictEqual(b.chuoi.moi, true); assert.strictEqual(b.chuoi.so, 2);
  const c = g.xpAward_(st, [], Date.UTC(2027, 0, 6, 23, 0), { hoc: true }); // 07/01 06:00 VN
  assert.strictEqual(c.chuoi.so, 3);
  const ch = w.ch();
  assert.deepStrictEqual(J(Object.keys(ch.lich).sort()), ['2027-01-05', '2027-01-06', '2027-01-07']);
});

t('TC-12.12 trạng thái đọc: lỡ 2 ngày, 0 thẻ → cuoi; lỡ 3 ngày, 0 thẻ → khep, so 0, khep.so; chỉ đọc không ghi Sheet', () => {
  const w = world();
  w.toDow(3); // thứ Tư: mai không phải thứ Hai (thứ Hai có thẻ mới thì không còn là "ngày cuối")
  const g = w.g, wk = g.xpWeek_(w.now()), today = w.today();
  w.setCh('HS0001', { so: 9, max: 12, ngayHoc: add(g, today, -3), the: 0, tuanThe: wk, lich: {} });
  const snap = JSON.stringify(g._sheets.ThanhTich._data());
  const v1 = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v1.trangThai, 'cuoi'); assert.strictEqual(v1.so, 9); assert.strictEqual(v1.lo, 2); assert.strictEqual(v1.homNay, false);
  assert.strictEqual(JSON.stringify(g._sheets.ThanhTich._data()), snap, 'không ghi khi chỉ đọc');
  w.setCh('HS0001', { so: 9, max: 12, ngayHoc: add(g, today, -4), the: 0, tuanThe: wk, lich: {} });
  const v2 = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v2.trangThai, 'khep'); assert.strictEqual(v2.so, 0);
  assert.deepStrictEqual(v2.khep, { so: 9, ngay: add(g, today, -1) });
  assert.strictEqual(v2.kyLuc, 12);
  w.setCh('HS0001', { so: 9, max: 12, ngayHoc: add(g, today, -4), the: 1, tuanThe: wk, lich: {} });
  const v3 = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v3.trangThai, 'cuoi'); assert.strictEqual(v3.theCon, 0, 'thẻ hiển thị trừ thẻ sẽ dùng');
  w.setCh('HS0001', { so: 0, max: 0, ngayHoc: '', the: 0, tuanThe: '', lich: {} });
  const v4 = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v4.trangThai, 'chua'); assert.strictEqual(v4.theCon, 1);
});

t('TC-12.13 lịch 28 ô từ thứ Hai 3 tuần trước, loại h/t/n/l/f đúng; lichHoc chỉ giữ 42 ngày', () => {
  const w = world();
  const g = w.g, now = w.now(), wk = g.xpWeek_(now), today = w.today();
  const tu = add(g, wk, -21);
  const lich = {}; lich[add(g, tu, 1)] = 'h'; lich[add(g, tu, 3)] = 't';
  w.set({ CHUOI_NGAY_NGHI: vnDate(add(g, tu, 5)) });
  w.setCh('HS0001', { so: 1, max: 1, ngayHoc: add(g, tu, 1), the: 0, tuanThe: wk, lich });
  const v = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v.lich.length, 28);
  assert.strictEqual(v.lich[0].ngay, tu);
  assert.strictEqual(new Date(tu + 'T00:00:00Z').getUTCDay(), 1, 'ô đầu là thứ Hai');
  const L = Object.fromEntries(v.lich.map((x) => [x.ngay, x.loai]));
  assert.strictEqual(L[tu], '', 'trước ngày học đầu tiên: ô trống');
  assert.strictEqual(L[add(g, tu, 1)], 'h');
  assert.strictEqual(L[add(g, tu, 3)], 't');
  assert.strictEqual(L[add(g, tu, 5)], 'n');
  assert.strictEqual(L[add(g, tu, 2)], 'l');
  assert.strictEqual(L[today], 'f');
  if (today < add(g, wk, 6)) assert.strictEqual(L[add(g, wk, 6)], 'f');
  // ghi ngày học mới → ngày cũ hơn 42 ngày bị bỏ khỏi lichHoc
  lich[add(g, today, -60)] = 'h';
  w.setCh('HS0001', { so: 1, max: 1, ngayHoc: add(g, tu, 1), the: 0, tuanThe: wk, lich });
  g.xpAward_(w.st(), [], now, { hoc: true });
  const c = w.ch();
  assert.strictEqual(c.lich[add(g, today, -60)], undefined);
  assert.strictEqual(c.lich[today], 'h');
});

t('TC-12.14 công tắc tắt: nộp bài vẫn tính chuỗi; bootstrap không có chuoi/nhac; nhacDaXem lỗi; bật lên thấy đúng', () => {
  const w = world({ on: false });
  const eid = w.makeExam();
  const r = w.exam(eid);
  assert.ok(!r.xp);
  assert.strictEqual(w.ch().so, 1);
  const b = ok(w.call('bootstrap'));
  assert.strictEqual(b.xp.bat, false);
  assert.strictEqual(b.xp.chuoi, undefined); assert.strictEqual(b.xp.nhac, undefined);
  assert.match(err(w.call('nhacDaXem', { id: 'x' })), /Thành tích đang tắt/);
  w.set({ CHO_THANH_TICH: 'CO' });
  const v = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v.so, 1); assert.strictEqual(v.homNay, true); assert.strictEqual(v.trangThai, 'chay');
});

t('TC-12.15 hàng ThanhTich cũ (Pha 10, chưa có 7 cột) đọc được; lần ghi đầu thêm 7 cột ở cuối, cột cũ giữ nguyên', () => {
  const w = world();
  const g = w.g;
  const data = g._sheets.ThanhTich._data();
  data.forEach((row) => row.splice(row.length - 17, 17)); // về đúng 10 cột của Pha 10 (Pha 14: +1 cột huyHieu, Pha 16: +1 cột hdXem, Pha 17: +1 cột nenTen, Pha 18: +1 cột nuocRut, Pha 19: +1 cột thuThach, Pha 23: +1 cột thangHoc)
  assert.strictEqual(data[0].length, 10);
  data.push(['HS0001', 'meo', 120, '', 0, '{}', '', 0, 0, '']);
  clearCache(g);
  const v = ok(w.call('xpMe'));
  assert.strictEqual(v.xp, 120);
  assert.strictEqual(v.chuoi.trangThai, 'chua');
  const eid = w.makeExam();
  w.exam(eid);
  const h = g._sheets.ThanhTich._data()[0];
  assert.deepStrictEqual(h.slice(0, 10), ['Mã HS', 'Nhân vật', 'Tổng XP', 'Ngày', 'XP trong ngày', 'Bộ đếm ngày (JSON)', 'Tuần (thứ Hai)', 'XP tuần này', 'XP tuần trước', 'Cập nhật']);
  assert.deepStrictEqual(h.slice(-16, -9), ['Chuỗi hiện tại', 'Kỷ lục chuỗi', 'Ngày học cuối', 'Lịch học (JSON)', 'Thẻ giữ lửa còn', 'Tuần đã phát thẻ', 'Chuỗi vừa tắt lửa (JSON)']);
  const tt = w.tt();
  assert.strictEqual(tt['Nhân vật'], 'meo');
  assert.ok(+tt['Tổng XP'] > 120);
  assert.strictEqual(String(tt['Chuỗi hiện tại']), '1');
});

t('Soát G-2/G-3/G-7: khép thì lịch không tô thẻ; thứ Hai có thẻ mới / hôm nay nghỉ chung thì không phải "ngày cuối"; ô ngày bị Sheets đổi kiểu vẫn đọc được', () => {
  const w = world();
  const g = w.g;
  w.toDow(0); // Chủ nhật
  const today = w.today(), wk = g.xpWeek_(w.now());
  w.setCh('HS0001', { so: 5, max: 5, ngayHoc: add(g, today, -3), the: 0, tuanThe: wk, lich: {} });
  assert.strictEqual(ok(w.call('xpMe')).chuoi.trangThai, 'chay', 'mai thứ Hai có thẻ mới');
  w.toDow(3);
  const t2 = w.today(), wk2 = g.xpWeek_(w.now());
  w.setCh('HS0001', { so: 5, max: 5, ngayHoc: add(g, t2, -3), the: 0, tuanThe: wk2, lich: {} });
  assert.strictEqual(ok(w.call('xpMe')).chuoi.trangThai, 'cuoi');
  w.set({ CHUOI_NGAY_NGHI: vnDate(t2) });
  assert.strictEqual(ok(w.call('xpMe')).chuoi.trangThai, 'chay', 'hôm nay nghỉ chung');
  w.set({ CHUOI_NGAY_NGHI: '' });
  w.setCh('HS0001', { so: 5, max: 5, ngayHoc: add(g, t2, -6), the: 1, tuanThe: wk2, lich: {} });
  const v = ok(w.call('xpMe')).chuoi;
  assert.strictEqual(v.trangThai, 'khep');
  assert.ok(!v.lich.some((x) => x.loai === 't'), 'không tô 🧊 khi chuỗi đã khép');
  const p = g.chuoiParse_({ chuoi: 3, ngayHoc: '09/12/2026', tuanThe: '07/12/2026 00:00:00' });
  assert.strictEqual(p.ngayHoc, '2026-12-09'); assert.strictEqual(p.tuanThe, '2026-12-07'); assert.strictEqual(p.so, 3);
});

t('TC-12.19 cột lichHoc hỏng JSON → nộp bài vẫn thành công, XP vẫn cộng, lịch dựng lại từ đầu', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid); w.next();
  const data = w.g._sheets.ThanhTich._data();
  const c = data[0].indexOf('Lịch học (JSON)');
  data.find((r) => r[0] === 'HS0001')[c] = '{hỏng';
  clearCache(w.g);
  const r = w.exam(eid);
  assert.ok(r.xp.cong.length);
  assert.strictEqual(r.xp.chuoi.so, 2);
  assert.deepStrictEqual(J(Object.keys(w.ch().lich)), [w.today()]);
  // lỗi bên trong chuoiHoc_ không làm hỏng XP
  const g = w.g, keep = g.chuoiHoc_;
  require('vm').runInContext('chuoiHoc_ = function () { throw new Error("giả lập lỗi"); };', g);
  w.next();
  const r2 = w.exam(eid);
  assert.ok(r2.id);
  assert.strictEqual(r2.xp.chuoi, undefined);
  g.chuoiHoc_ = keep;
});

/* ---------- Cần nhắc + lời nhắc ---------- */

function lop(w) {
  const g = w.g;
  const mk = (hoTen) => ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: '12A9', ngaySinh: '01/01/2008' } })).id;
  const ids = { A: mk('Trần Văn An'), B: mk('Lê Thị Bình'), C: mk('Phạm Văn Cường'), D: mk('Đỗ Thị Dung'), E: mk('Vũ Văn Em'), F: mk('Hồ Thị Phương') };
  const today = w.today(), wk = g.xpWeek_(w.now());
  w.setCh(ids.A, { so: 2, max: 2, ngayHoc: add(g, today, -6), the: 2, tuanThe: wk, lich: {} });
  const fmt = (ms) => g.fmtDateTime_(new Date(ms));
  g.appendRows_('KetQua', [{ nopLuc: fmt(w.now() - 5 * DAY), hoTen: 'Lê Thị Bình', lop: '12A9', tieuDe: 'Đề thử', diem: 6, id: 'KQB', studentId: ids.B, examId: 'X' }]);
  w.setCh(ids.D, { so: 4, max: 4, ngayHoc: today, the: 1, tuanThe: wk, lich: {} }, { tuan: g.xpPrevWeek_(wk), xpTuan: 30 });
  w.setCh(ids.E, { so: 11, max: 11, ngayHoc: add(g, today, -6), the: 0, tuanThe: wk, lich: {} }, { tuan: g.xpPrevWeek_(wk), xpTuan: 120 });
  w.setCh(ids.F, { so: 20, max: 20, ngayHoc: today, the: 2, tuanThe: wk, lich: {} }, { tuan: g.xpPrevWeek_(wk), xpTuan: 200 });
  clearCache(g);
  return ids;
}
const setMoc = (w, d) => { w.g.PropertiesService.getScriptProperties().setProperty('THANH_TICH_TU', d); };

t('TC-12.16 adminCanNhac: VANG 5 / VANG 4 (từ KetQua) / chưa làm bài nào; XP_THAP; KHEP 11; em học đều không có; không PIN, email; học sinh gọi → lỗi', () => {
  const w = world();
  const ids = lop(w);
  setMoc(w, '2020-01-06');
  const r = ok(w.g.call('adminCanNhac', { token: w.tTok, lop: '12A9' }));
  const by = Object.fromEntries(r.hocSinh.map((h) => [h.id, h]));
  const ly = (id) => Object.fromEntries(by[id].lyDo.map((l) => [l.ma, l.so]));
  assert.strictEqual(r.tong, 6);
  assert.deepStrictEqual(r.caiDat, { sauNgay: 3, xpTuan: 50, matChuoi: 5 });
  assert.strictEqual(ly(ids.A).VANG, 5, 'đếm ngày đã qua (tới hôm qua) — soát G-5');
  assert.strictEqual(ly(ids.B).VANG, 4);
  assert.strictEqual(ly(ids.C).VANG, null);
  assert.strictEqual(ly(ids.D).XP_THAP, 30);
  assert.strictEqual(ly(ids.D).VANG, undefined);
  assert.strictEqual(ly(ids.E).KHEP, 11);
  assert.ok(!by[ids.F], 'em học đều không có trong danh sách');
  assert.strictEqual(r.hocHomNay, 2);
  // thứ tự: VANG lâu nhất trước (chưa làm bài nào đứng đầu), rồi KHEP, rồi XP_THAP
  assert.deepStrictEqual(r.hocSinh.map((h) => h.id), [ids.C, ids.A, ids.E, ids.B, ids.D]);
  const js = JSON.stringify(r);
  assert.ok(!/"pin"|"email"|0101/.test(js), 'không có PIN, email');
  // THANH_TICH_TU mới trong tuần này → không xét XP_THAP
  setMoc(w, w.g.xpWeek_(w.now()));
  const r2 = ok(w.g.call('adminCanNhac', { token: w.tTok, lop: '12A9' }));
  assert.ok(!r2.hocSinh.some((h) => h.lyDo.some((l) => l.ma === 'XP_THAP')));
  assert.ok(err(w.call('adminCanNhac', { lop: '12A9' })));
  // ô thống kê Tổng quan
  const ov = ok(w.g.call('adminOverview', { token: w.tTok }));
  assert.ok(typeof ov.canNhac === 'number' && ov.canNhac >= 4);
  // công tắc tắt: vẫn dùng được (Q5)
  w.set({ CHO_THANH_TICH: 'KHONG' });
  const r3 = ok(w.g.call('adminCanNhac', { token: w.tTok, lop: '12A9' }));
  assert.strictEqual(r3.bat, false); assert.ok(r3.hocSinh.length >= 4);
});

t('TC-12.17 adminNhac WEB: ghi LoiNhac, thay {ten}; gửi lần hai trong ngày → boQua; 61 em → lỗi; > 300 ký tự cắt, bỏ thẻ HTML; tắt công tắc: WEB lỗi, CHEP ghi được', () => {
  const w = world();
  const ids = lop(w);
  const g = w.g;
  const r = ok(g.call('adminNhac', { token: w.tTok, ids: [ids.A, ids.B], noiDung: 'Mấy hôm nay chưa thấy {ten} luyện đề. <b>Làm</b> một đề nhanh nhé.', kenh: 'WEB' }));
  assert.strictEqual(r.gui, 2); assert.deepStrictEqual(r.boQua, []);
  const rows = w.table('LoiNhac');
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0]['Lời nhắc'], 'Mấy hôm nay chưa thấy An luyện đề. Làm một đề nhanh nhé.');
  assert.strictEqual(rows[0]['Kênh'], 'WEB');
  assert.match(rows[0]['Mã lý do'], /VANG/);
  assert.ok(!/@|0101/.test(JSON.stringify(rows)));
  const r2 = ok(g.call('adminNhac', { token: w.tTok, ids: [ids.A, ids.C], noiDung: 'Nhắc lại {ten}', kenh: 'WEB' }));
  assert.strictEqual(r2.gui, 1);
  assert.deepStrictEqual(r2.boQua.map((x) => x.id), [ids.A]);
  const many = Array.from({ length: 61 }, (_, i) => 'HS' + String(i + 100).padStart(4, '0'));
  assert.match(err(g.call('adminNhac', { token: w.tTok, ids: many, noiDung: 'x', kenh: 'CHEP' })), /tối đa 60/);
  ok(g.call('adminNhac', { token: w.tTok, ids: [ids.D], noiDung: 'a'.repeat(400), kenh: 'CHEP' }));
  assert.strictEqual(w.table('LoiNhac').slice(-1)[0]['Lời nhắc'].length, 300);
  w.set({ CHO_THANH_TICH: 'KHONG' });
  assert.match(err(g.call('adminNhac', { token: w.tTok, ids: [ids.E], noiDung: 'x', kenh: 'WEB' })), /Bật Thành tích/);
  const c = ok(g.call('adminNhac', { token: w.tTok, ids: [ids.E, ids.E], noiDung: '{ten} ơi', kenh: 'CHEP' }));
  assert.strictEqual(c.gui, 1); assert.strictEqual(c.ds[0].noiDung, 'Em ơi');
  // cột "Đã nhắc" trong danh sách
  const cn = ok(g.call('adminCanNhac', { token: w.tTok, lop: '12A9' }));
  const e = cn.hocSinh.find((h) => h.id === ids.E);
  assert.ok(e.nhacLuc); assert.strictEqual(e.nhacKenh, 'CHEP');
  assert.ok(err(w.call('adminNhac', { ids: [ids.A], noiDung: 'x', kenh: 'CHEP' })), 'học sinh không gọi được');
});

t('TC-12.18 bootstrap có lời nhắc chưa xem; nhacDaXem → hết; em khác không đánh dấu được; quá 7 ngày không hiện', () => {
  const w = world();
  const g = w.g;
  ok(g.call('adminNhac', { token: w.tTok, ids: ['HS0001'], noiDung: '{ten} ơi, làm một đề nhanh nhé.', kenh: 'WEB' }));
  const b = ok(w.call('bootstrap'));
  assert.ok(b.xp.nhac);
  assert.strictEqual(b.xp.nhac.noiDung, 'Mẫu ơi, làm một đề nhanh nhé.');
  const id = b.xp.nhac.id;
  const other = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen: 'Bạn Khác', lop: '12A1', ngaySinh: '02/02/2008' } }));
  const pin = g.pinOf_(g.findStudent_(other.id));
  const tok2 = ok(g.call('loginPin', { studentId: other.id, pin })).token;
  assert.match(err(w.call('nhacDaXem', { id }, tok2)), /Không tìm thấy/);
  assert.strictEqual(w.table('LoiNhac')[0]['Lúc em bấm ×'], '');
  ok(w.call('nhacDaXem', { id }));
  assert.ok(w.table('LoiNhac')[0]['Lúc em bấm ×']);
  assert.strictEqual(ok(w.call('xpMe')).nhac, null);
  // lời nhắc cũ hơn 7 ngày không hiện
  w.next();
  w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; // phiên quản trị 1 ngày: chạy sát sau nửa đêm thì w.next() tua quá 24 giờ
  ok(g.call('adminNhac', { token: w.tTok, ids: ['HS0001'], noiDung: 'Lời nhắc cũ', kenh: 'WEB' }));
  assert.strictEqual(ok(w.call('xpMe')).nhac.noiDung, 'Lời nhắc cũ');
  g._tua(8 * DAY); clearCache(g);
  assert.strictEqual(ok(w.call('xpMe')).nhac, null);
});

t('adminHocSinhChuoi: lịch, chuỗi, kỷ lục, 3 điểm gần nhất; không PIN', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid, { dung: 4 }); w.exam(eid); w.exam(eid, { dung: 6 }); w.exam(eid);
  const r = ok(w.g.call('adminHocSinhChuoi', { token: w.tTok, id: 'HS0001' }));
  assert.strictEqual(r.chuoi, 1); assert.strictEqual(r.lich.length, 28);
  assert.strictEqual(r.diemGanDay.length, 3);
  assert.strictEqual(r.diemGanDay[0].diem, 10);
  assert.strictEqual(r.diemGanDay[1].diem, 7.5);
  assert.ok(!/0101|"pin"/.test(JSON.stringify(r)));
  assert.ok(err(w.g.call('adminHocSinhChuoi', { token: w.tTok, id: 'HS9999' })));
});

t('Pha 11 + 12: đề nhanh/nhiệm vụ không phá chuỗi; nhiệm vụ không có bài nộp không tính ngày học', () => {
  const w = world({ nv: true });
  const eid = w.makeExam();
  ok(w.call('xpMe'));
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 1);
  assert.ok(Array.isArray(r.xp.cong));
});

console.log(passed + ' phép thử đạt' + (process.exitCode ? ', CÓ LỖI' : ''));
