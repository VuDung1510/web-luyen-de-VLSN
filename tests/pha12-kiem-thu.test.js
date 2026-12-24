// Kiểm thử độc lập Pha 12 (vai Kiểm thử) — ca biên của chuỗi ngày học + danh sách Cần nhắc + lời nhắc.
// Chạy: node tests/pha12-kiem-thu.test.js   (ONLY=chuỗi-con để chạy một phần)
// Viết theo đặc tả docs/spec/pha-12-chuoi-ngay.md (§2 luật chuỗi, §3 ngày nghỉ, §5 Cần nhắc, §6 action).
// Dữ liệu tự soạn ("Câu thử"), không có PIN/mật khẩu thật (PIN mẫu của gas-shim, mật khẩu quản trị đọc từ Sheet giả).
const assert = require('assert');
const vm = require('vm');
const { createContext } = require('./gas-shim');

let passed = 0, failed = 0;
const fails = [];
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; fails.push(name); console.error('  ✗ ' + name + '\n    ' + String(e.stack || e).split('\n').slice(0, 5).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi, nhận: ' + JSON.stringify(r).slice(0, 200)); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3, VN = 7 * 3600e3;
const J = (x) => JSON.parse(JSON.stringify(x));

function patchClock(g) {
  vm.runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; });

/** Thế giới thử: 1 giáo viên, HS0001 (PIN mẫu của shim), đề thi "Câu thử". */
function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.login(); const r = ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); clearCache(g); return r; };
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: 'KHONG' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.admin = (a, b) => { w.login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B'), tn(7, 'C'), tn(8, 'D')];
  w.makeExam = (phut) => { w.login(); return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: 'Đề kiểm thử 12', trangThai: 'MO', thoiGian: phut || 30, hienLoiGiai: 'NGAY' }, questions: w.qs })).id; };
  /** Làm và nộp đề: n câu trả lời, dung câu đúng, mất `phut` phút (tua đồng hồ). */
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
  w.now = () => g.Date.now();
  w.today = () => g.dayOf_(w.now());
  w.wk = () => g.xpWeek_(w.now());
  w.add = (d, n) => g.nvAddDays_(d, n);
  w.dow = () => new Date(w.now() + VN).getUTCDay();
  /** Tới đầu ngày (giờ VN) + h giờ m phút, sau n ngày (n = 0: hôm nay — chỉ dùng khi giờ đích còn ở phía sau). */
  w.toVN = (n, h, m) => {
    const vn = new Date(w.now() + VN);
    const mid = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - VN; // 00:00 VN hôm nay (ms UTC)
    const dich = mid + n * DAY + (h * 60 + m) * 60e3;
    assert.ok(dich > w.now(), 'chỉ tua tới');
    g._tua(dich - w.now()); clearCache(g);
  };
  w.next = (n = 1) => w.toVN(n, 1, 0);
  w.toDow = (dow) => { do w.next(); while (w.dow() !== dow); };
  w.ch = (sid) => g.chuoiParse_(g.xpRowOf_(sid || 'HS0001', true));
  /** Ghi thẳng phần chuỗi (dựng tình huống) — như dữ liệu đã có từ trước. */
  w.setCh = (sid, ch, extra) => {
    g.__MEMO();
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    s.ch = Object.assign(g.chuoiParse_(null), ch);
    Object.assign(s, extra || {});
    g.xpSave_(sid, row, s, now); clearCache(g);
  };
  /** Một ngày học (gọi đúng như xpForExam_/xpForPractice_ làm khi bài nghiêm túc). */
  w.hoc = (sid) => { g.__MEMO(); clearCache(g); return g.xpAward_(g.findStudent_(sid || 'HS0001'), [], w.now(), { hoc: true }); };
  w.view = (tok) => ok(w.call('xpMe', {}, tok)).chuoi;
  return w;
}
const vnDate = (d) => d.split('-').reverse().join('/');

console.log('Pha 12 — Kiểm thử độc lập (ca biên):');

/* ================= A. Ma trận lỡ 2/3/4/5 ngày × 0/1/2 thẻ ================= */
// Dựng: chuỗi 7, kỷ lục 7, học lần cuối cách hôm nay lo+1 ngày (lo ngày lỡ), tuanThe = tuần này (không phát thêm).
// Mong đợi theo §2: còn cháy khi lo ≤ 2 + thẻ; 'cuoi' khi lo = 2 + thẻ; 'khep' khi lo > 2 + thẻ, khep.ngay = ngày lỡ thứ (3 + thẻ).
for (const lo of [2, 3, 4, 5]) {
  for (const the of [0, 1, 2]) {
    t(`A lỡ ${lo} ngày, ${the} thẻ: trạng thái đọc + khi học lại`, () => {
      const w = world();
      const today = w.today();
      const ngayHoc = w.add(today, -(lo + 1));
      const loDays = Array.from({ length: lo }, (_, i) => w.add(ngayHoc, i + 1));
      w.setCh('HS0001', { so: 7, max: 7, ngayHoc, the, tuanThe: w.wk(), lich: { [ngayHoc]: 'h' } });
      const v = w.view();
      const song = lo <= 2 + the;
      assert.strictEqual(v.lo, lo, 'lo');
      if (song) {
        const maiThuHai = new Date(Date.parse(w.add(today, 1) + 'T00:00:00Z')).getUTCDay() === 1;
        assert.strictEqual(v.trangThai, lo === 2 + the && !(maiThuHai && the < 2) ? 'cuoi' : 'chay', 'trạng thái');
        assert.strictEqual(v.so, 7);
        assert.strictEqual(v.theCon, the - Math.max(0, lo - 2), 'thẻ hiển thị');
        assert.strictEqual(v.khep, null);
      } else {
        assert.strictEqual(v.trangThai, 'khep');
        assert.strictEqual(v.so, 0);
        assert.deepStrictEqual(v.khep, { so: 7, ngay: loDays[2 + the] });
        assert.strictEqual(v.kyLuc, 7);
      }
      // Lịch đọc: ngày lỡ thứ 3.. được "dùng thẻ" (t) nếu còn cháy
      const L = Object.fromEntries(v.lich.map((x) => [x.ngay, x.loai]));
      loDays.forEach((d, i) => {
        if (!(d in L)) return;
        const exp = i >= 2 && song ? 't' : 'l'; // khép thì không tô 🧊 (thẻ không bị dùng)
        assert.strictEqual(L[d], exp, 'lịch ' + d);
      });
      const r = w.hoc();
      assert.strictEqual(r.chuoi.moi, true);
      const c = w.ch();
      if (song) {
        assert.strictEqual(r.chuoi.so, 8);
        assert.strictEqual(r.chuoi.dungThe, Math.max(0, lo - 2));
        assert.strictEqual(c.the, the - Math.max(0, lo - 2));
        loDays.forEach((d, i) => assert.strictEqual(c.lich[d], i >= 2 ? 't' : undefined, 'lichHoc ' + d));
        assert.strictEqual(c.mat, null);
        assert.strictEqual(c.max, 8);
      } else {
        assert.strictEqual(r.chuoi.so, 1);
        assert.strictEqual(r.chuoi.khepCu, 7);
        assert.strictEqual(r.chuoi.dungThe, 0);
        assert.strictEqual(c.the, the, 'khép thì thẻ giữ nguyên');
        assert.deepStrictEqual(J(c.mat), { so: 7, ngay: loDays[2 + the] });
        assert.strictEqual(c.max, 7, 'kỷ lục giữ');
        loDays.forEach((d) => assert.strictEqual(c.lich[d], undefined, 'khép: không ghi t'));
      }
      assert.strictEqual(c.lich[today], 'h');
      assert.strictEqual(c.ngayHoc, today);
      // Không trừ XP: tổng XP không giảm
      assert.ok(+w.tt()['Tổng XP'] >= 0);
    });
  }
}

t('A lỡ 1 ngày (ngày hôm qua) → chuỗi +1, trạng thái đọc "chay", không dùng thẻ', () => {
  const w = world();
  w.setCh('HS0001', { so: 3, max: 5, ngayHoc: w.add(w.today(), -2), the: 0, tuanThe: w.wk(), lich: {} });
  const v = w.view();
  assert.strictEqual(v.trangThai, 'chay'); assert.strictEqual(v.lo, 1);
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 4); assert.strictEqual(r.chuoi.dungThe, 0);
  assert.strictEqual(w.ch().max, 5);
});

/* ================= B. Thẻ giữ lửa qua thứ Hai (thời gian thật) ================= */
t('B học thứ Sáu (1 thẻ), lỡ T7–CN–T2–T3, học thứ Tư → thứ Hai phát thêm 1 thẻ, dùng 2 thẻ, chuỗi giữ', () => {
  const w = world();
  const eid = w.makeExam();
  w.toDow(5);
  const r1 = w.exam(eid);
  assert.strictEqual(r1.xp.chuoi.so, 1); assert.strictEqual(r1.xp.chuoi.theCon, 1);
  const d0 = w.today();
  // Chủ nhật: lỡ 1 → chay; thứ Hai (phát thẻ, 2 thẻ): lỡ 2 → chay; thứ Ba: lỡ 3 → chay (dùng 1); thứ Tư 01:00: lỡ 4 → cuoi
  w.next(2); assert.strictEqual(w.view().trangThai, 'chay');
  w.next(); let v = w.view(); assert.strictEqual(v.theCon, 2); assert.strictEqual(v.trangThai, 'chay');
  w.next(); v = w.view(); assert.strictEqual(v.theCon, 1); assert.strictEqual(v.trangThai, 'chay');
  w.next(); v = w.view(); assert.strictEqual(v.theCon, 0); assert.strictEqual(v.trangThai, 'cuoi');
  assert.strictEqual(v.so, 1);
  const r = w.exam(eid);
  assert.strictEqual(r.xp.chuoi.so, 2); assert.strictEqual(r.xp.chuoi.dungThe, 2); assert.strictEqual(r.xp.chuoi.theCon, 0);
  const c = w.ch();
  assert.strictEqual(c.lich[w.add(d0, 3)], 't'); assert.strictEqual(c.lich[w.add(d0, 4)], 't');
  assert.strictEqual(c.tuanThe, w.wk());
});

t('B nhiều thứ Hai trong khoảng lỡ: tuanThe cũ 2 tuần + 0 thẻ → phát 2 (không quá 2); lỡ 4 → giữ; tuanThe cũ 5 tuần, 1 thẻ → vẫn 2', () => {
  const w = world();
  const today = w.today();
  w.setCh('HS0001', { so: 5, max: 5, ngayHoc: w.add(today, -5), the: 0, tuanThe: w.add(w.wk(), -14), lich: {} });
  const v = w.view();
  assert.strictEqual(v.theCon, 0); assert.strictEqual(v.trangThai, 'cuoi');
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 6); assert.strictEqual(r.chuoi.dungThe, 2);
  w.setCh('HS0001', { so: 5, max: 6, ngayHoc: w.add(today, -1), the: 1, tuanThe: w.add(w.wk(), -35), lich: {} });
  assert.strictEqual(w.view().theCon, 2);
});

t('B khép chuỗi khi lỡ dài qua 2 thứ Hai: khep.ngay = ngày lỡ thứ (3 + thẻ sau khi phát)', () => {
  const w = world();
  const today = w.today();
  const ngayHoc = w.add(today, -11); // lỡ 10 ngày
  w.setCh('HS0001', { so: 9, max: 12, ngayHoc, the: 0, tuanThe: w.add(w.wk(), -14), lich: {} });
  const v = w.view();
  assert.strictEqual(v.trangThai, 'khep');
  assert.deepStrictEqual(v.khep, { so: 9, ngay: w.add(ngayHoc, 5) });
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 1); assert.strictEqual(r.chuoi.khepCu, 9);
  assert.strictEqual(w.ch().the, 2, 'khép: thẻ (đã phát) giữ nguyên');
  assert.strictEqual(w.ch().max, 12);
});

/* ================= C. Ngày nghỉ chung ================= */
t('C ngày nghỉ chung chồng lên ngày lỡ: học d0, lỡ d0+1, nghỉ d0+2..3, lỡ d0+4, học d0+5 (0 thẻ) → giữ, không dùng thẻ', () => {
  const w = world();
  const today = w.today();
  const d0 = w.add(today, -5);
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(d0, 2)) + ' - ' + vnDate(w.add(d0, 3)) });
  w.setCh('HS0001', { so: 4, max: 4, ngayHoc: d0, the: 0, tuanThe: w.wk(), lich: {} });
  const v = w.view();
  assert.strictEqual(v.lo, 2); assert.strictEqual(v.trangThai, 'cuoi');
  const L = Object.fromEntries(v.lich.map((x) => [x.ngay, x.loai]));
  if (L[w.add(d0, 2)] !== undefined) assert.strictEqual(L[w.add(d0, 2)], 'n');
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 5); assert.strictEqual(r.chuoi.dungThe, 0);
});

t('C ngày nghỉ chung chồng một phần: lỡ 3 ngày (bỏ ngày nghỉ), 0 thẻ → khép, khep.ngay là ngày lỡ thật thứ 3 (bỏ qua ngày nghỉ)', () => {
  const w = world();
  const today = w.today();
  const d0 = w.add(today, -5); // d0+1 lỡ, d0+2 nghỉ, d0+3 lỡ, d0+4 lỡ
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(d0, 2)) });
  w.setCh('HS0001', { so: 6, max: 6, ngayHoc: d0, the: 0, tuanThe: w.wk(), lich: {} });
  const v = w.view();
  assert.strictEqual(v.lo, 3); assert.strictEqual(v.trangThai, 'khep');
  assert.deepStrictEqual(v.khep, { so: 6, ngay: w.add(d0, 4) });
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 1);
  assert.deepStrictEqual(J(w.ch().mat), { so: 6, ngay: w.add(d0, 4) });
});

t('C học đúng ngày nghỉ chung → vẫn cộng chuỗi, lịch ô đó là h', () => {
  const w = world();
  const today = w.today();
  w.set({ CHUOI_NGAY_NGHI: vnDate(today) });
  w.setCh('HS0001', { so: 2, max: 2, ngayHoc: w.add(today, -1), the: 0, tuanThe: w.wk(), lich: {} });
  const r = w.hoc();
  assert.strictEqual(r.chuoi.so, 3);
  const L = Object.fromEntries(w.view().lich.map((x) => [x.ngay, x.loai]));
  assert.strictEqual(L[today], 'h');
});

t('C thầy thêm ngày nghỉ ĐÃ QUA: chuỗi đang "khép" (chỉ đọc) sống lại; chuỗi đã ghi chuoiMat thì không mở lại', () => {
  const w = world();
  const today = w.today();
  const d0 = w.add(today, -4); // lỡ 3 ngày, 0 thẻ → khép (chỉ đọc)
  w.setCh('HS0001', { so: 8, max: 8, ngayHoc: d0, the: 0, tuanThe: w.wk(), lich: {} });
  assert.strictEqual(w.view().trangThai, 'khep');
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(d0, 1)) });
  const v = w.view();
  assert.strictEqual(v.trangThai, 'cuoi'); assert.strictEqual(v.so, 8);
  // đã khép và ghi chuoiMat: thêm ngày nghỉ không mở lại
  w.set({ CHUOI_NGAY_NGHI: '' });
  w.hoc(); // học hôm nay → khép, chuoi 1
  assert.strictEqual(w.ch().so, 1);
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(d0, 1)) + '-' + vnDate(w.add(d0, 3)) });
  const v2 = w.view();
  assert.strictEqual(v2.so, 1); assert.strictEqual(w.ch().mat.so, 8);
});

t('C CHUOI_NGAY_NGHI sai định dạng: lưu bị từ chối "Không hiểu"; khoảng ngược, ngày 31/02, khoảng > 62 ngày bị bỏ, phần đúng vẫn dùng', () => {
  const w = world();
  const e = err(w.admin('adminSaveSettings', { settings: { CHUOI_NGAY_NGHI: '20/11/2026, 12/02/2027-05/02/2027' } }));
  assert.match(e, /Không hiểu/i);
  const p = w.g.chuoiNghiParse_('31/02/2027; 1/1/2027-5/12/2027 , 2/1/2027\n10/1/2027 – 11/1/2027; 32/1/2027; 1/13/2027');
  assert.deepStrictEqual(J(p.sai), ['31/02/2027', '1/1/2027-5/12/2027', '32/1/2027', '1/13/2027']);
  assert.deepStrictEqual(Object.keys(p.set).sort(), ['2027-01-02', '2027-01-10', '2027-01-11']);
  ok(w.admin('adminSaveSettings', { settings: { CHUOI_NGAY_NGHI: '' } }));
});

/* ================= D. Ranh giới giờ VN (nộp bài thật) ================= */
t('D nộp 23:59 và 00:01 giờ VN (bài thật) là hai ngày học; homNay đổi lúc 00:00 VN', () => {
  const w = world();
  const eid = w.makeExam(3); // 3 phút → 1/3 = 1 phút
  w.toVN(1, 23, 57);
  const r1 = w.exam(eid, { phut: 2 }); // nộp 23:59
  assert.strictEqual(new Date(w.now() + VN).getUTCHours(), 23);
  assert.strictEqual(r1.xp.chuoi.so, 1);
  const d1 = w.today();
  g_tuaPhut(w, 0.5);
  assert.strictEqual(w.view().homNay, true, '23:59:30 vẫn là hôm nay');
  g_tuaPhut(w, 0.5); // 00:00:00
  const v = w.view();
  assert.strictEqual(v.homNay, false, 'sau 00:00 VN là ngày mới'); assert.strictEqual(v.trangThai, 'chay'); assert.strictEqual(v.lo, 0);
  const r2 = w.exam(eid, { phut: 1 }); // bắt đầu 00:00, nộp 00:01
  assert.strictEqual(r2.xp.chuoi.moi, true); assert.strictEqual(r2.xp.chuoi.so, 2);
  assert.strictEqual(w.today(), w.add(d1, 1));
  assert.deepStrictEqual(Object.keys(w.ch().lich).sort(), [d1, w.add(d1, 1)]);
});
function g_tuaPhut(w, p) { w.g._tua(p * 60000); clearCache(w.g); }

t('D bắt đầu 23:50, nộp 00:05 → tính cho ngày NỘP (ngày mới), không phải ngày bắt đầu', () => {
  const w = world();
  const eid = w.makeExam(30);
  w.toVN(1, 23, 50);
  const dStart = w.today();
  const r = w.exam(eid, { phut: 15 });
  assert.strictEqual(r.xp.chuoi.so, 1);
  assert.strictEqual(w.ch().ngayHoc, w.add(dStart, 1));
});

t('D 06:59 VN thứ Hai (= 23:59 UTC Chủ nhật) phát thẻ tuần mới; 06:59 VN (CN 23:59 UTC) đúng là thứ Hai VN', () => {
  const w = world();
  w.toDow(0); // Chủ nhật: học, 0 thẻ
  w.setCh('HS0001', { so: 2, max: 2, ngayHoc: w.today(), the: 0, tuanThe: w.wk(), lich: {} });
  w.toVN(1, 1, 0); // 01:00 thứ Hai VN
  // đang 01:00 thứ Hai VN = 18:00 UTC Chủ nhật
  assert.strictEqual(new Date(w.now()).getUTCDay(), 0, 'UTC vẫn là Chủ nhật');
  assert.strictEqual(w.g.xpWeek_(w.now()), w.today(), 'tuần VN bắt đầu hôm nay');
  assert.strictEqual(w.view().theCon, 1, 'đã phát thẻ thứ Hai theo giờ VN');
});

/* ================= E. Bài không nghiêm túc / hết lượt / trần ================= */
t('E điều kiện nghiêm túc ở biên: 3/8 câu không tính; 4/8 câu (đúng nửa) tính', () => {
  const w = world();
  const eid = w.makeExam();
  const r0 = w.exam(eid, { n: 3 });
  assert.strictEqual(r0.xp.chuoi, undefined);
  assert.strictEqual(w.ch().ngayHoc, '');
  const r1 = w.exam(eid, { n: 4 });
  assert.strictEqual(r1.xp.chuoi && r1.xp.chuoi.so, 1);
});

t('E thời gian ở biên (đề 30 phút): 9 phút không tính; 10 phút (đúng 1/3) tính', () => {
  const w = world();
  const eid = w.makeExam(30);
  const r0 = w.exam(eid, { phut: 9 });
  assert.strictEqual(r0.xp.lyDo, 'IT_GIO');
  assert.strictEqual(r0.xp.chuoi, undefined);
  const r1 = w.exam(eid, { phut: 10 });
  assert.strictEqual(r1.xp.chuoi && r1.xp.chuoi.so, 1);
});

t('E đề thi đủ câu, đủ giờ: sai hết → chưa tính ngày học, có lý do; đúng 1 câu (< 1/3) → tính (thầy chốt 24/12/2026)', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid, { dung: 0 });
  assert.strictEqual(r.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(r.xp.chuoi, undefined, 'sai hết thì chưa phải ngày học');
  assert.ok(r.xp.chuoiSai, 'báo lý do cho em');
  const r1 = w.exam(eid, { dung: 1 });
  assert.strictEqual(r1.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(r1.xp.chuoi.so, 1, 'đúng 1 câu là đủ');
  const r2 = w.exam(eid, { dung: 0 });
  assert.strictEqual(r2.xp.chuoiSai, undefined, 'hôm nay đã có ngày học thì không nhắc');
});

t('E lượt 3, 4 cùng đề (HET_LUOT_DE, 0 XP) là bài đầu ngày → tính ngày học, có dòng chuỗi', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid); w.exam(eid);
  w.next();
  const r = w.exam(eid);
  assert.strictEqual(r.xp.lyDo, 'HET_LUOT_DE');
  assert.strictEqual(r.xp.chuoi.moi, true); assert.strictEqual(r.xp.chuoi.so, 2);
  const r4 = w.exam(eid);
  assert.strictEqual(r4.xp.chuoi, undefined, 'bài thứ hai trong ngày không nhắc lại');
});

t('E đã chạm trần XP ngày trước bài đầu tiên → vẫn tính ngày học (bài thi thật)', () => {
  const w = world();
  const eid = w.makeExam();
  w.setCh('HS0001', { so: 0, max: 0, ngayHoc: '', the: 0, tuanThe: '', lich: {} }, { xpNgay: 250 });
  const r = w.exam(eid);
  assert.ok(r.xp.chuoi && r.xp.chuoi.so === 1);
});

t('E nộp lại cùng lượt (bấm nộp hai lần) không cộng chuỗi lần hai, không lỗi', () => {
  const w = world();
  const eid = w.makeExam();
  const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }));
  w.g._tua(12 * 60000);
  const ans = {}; s.questions.forEach((q) => { ans[q.stt] = w.qs[q.stt - 1].dapAn; });
  const a = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  const b = w.call('submitExam', { attemptToken: s.attemptToken, answers: ans });
  assert.strictEqual(a.xp.chuoi.so, 1);
  assert.strictEqual(w.ch().so, 1);
  if (b.ok && b.data.xp && b.data.xp.chuoi) assert.notStrictEqual(b.data.xp.chuoi.moi === true && b.data.xp.chuoi.so === 2, true);
});

/* ================= F. Công tắc ================= */
t('F công tắc tắt 3 ngày (học 3 ngày) rồi bật: chuỗi 3, lịch 3 ô h; lúc tắt không có chuoi/nhac, nhacDaXem lỗi XP_OFF', () => {
  const w = world({ on: false });
  const eid = w.makeExam();
  w.toDow(2);
  const days = [];
  for (let i = 0; i < 3; i++) { const r = w.exam(eid); assert.ok(!r.xp, 'tắt: không gửi xp'); days.push(w.today()); w.next(); }
  const b = ok(w.call('bootstrap'));
  assert.ok(!b.xp || b.xp.chuoi === undefined); assert.ok(!b.xp || b.xp.nhac === undefined);
  assert.ok(!/"chuoi"|"nhac"/.test(JSON.stringify(b.xp || {})), 'bootstrap.xp không lộ chuoi/nhac khi tắt');
  assert.match(err(w.call('nhacDaXem', { id: 'abc' })), /tắt/i);
  const me = ok(w.call('xpMe')); assert.strictEqual(me.bat, false); assert.strictEqual(me.chuoi, undefined);
  w.set({ CHO_THANH_TICH: 'CO' });
  const v = w.view();
  assert.strictEqual(v.so, 3); assert.strictEqual(v.homNay, false); assert.strictEqual(v.trangThai, 'chay');
  const L = Object.fromEntries(v.lich.map((x) => [x.ngay, x.loai]));
  days.forEach((d) => assert.strictEqual(L[d], 'h'));
  assert.strictEqual(v.thangNay, days.filter((d) => d.slice(0, 7) === w.today().slice(0, 7)).length);
});

t('F lời nhắc WEB gửi lúc bật → tắt: không hiện → bật lại (trong 7 ngày): hiện lại; lời nhắc CHEP không bao giờ hiện cho em', () => {
  const w = world();
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Chép {ten}', kenh: 'CHEP' }));
  assert.strictEqual(ok(w.call('bootstrap')).xp.nhac, null, 'CHEP không hiện trên web');
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Web {ten}', kenh: 'WEB' }));
  w.set({ CHO_THANH_TICH: 'KHONG' });
  const b = ok(w.call('bootstrap'));
  assert.ok(!b.xp || !b.xp.nhac);
  w.set({ CHO_THANH_TICH: 'CO' });
  assert.match(ok(w.call('bootstrap')).xp.nhac.noiDung, /^Web /);
});

/* ================= G. Sheet cũ ================= */
t('G thiếu trang LoiNhac: bootstrap/xpMe nhac = null, adminCanNhac chạy, adminNhac tự tạo trang', () => {
  const w = world();
  const ss = w.g.SpreadsheetApp.getActiveSpreadsheet();
  ss.deleteSheet(ss.getSheetByName('LoiNhac'));
  clearCache(w.g);
  assert.ok(!w.g._sheets.LoiNhac);
  assert.strictEqual(ok(w.call('bootstrap')).xp.nhac, null);
  ok(w.admin('adminCanNhac', { lop: '' }));
  ok(w.admin('adminOverview'));
  const r = ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Chào {ten}', kenh: 'WEB' }));
  assert.strictEqual(r.gui, 1);
  assert.ok(w.g._sheets.LoiNhac);
  assert.strictEqual(w.table('LoiNhac').length, 1);
  assert.ok(ok(w.call('bootstrap')).xp.nhac);
});

t('G ThanhTich 10 cột (Pha 10) nhiều em + thiếu trang ThanhTich: adminCanNhac, adminHocSinhChuoi đọc được', () => {
  const w = world();
  const g = w.g;
  const ids = ['A', 'B'].map((x) => ok(w.admin('adminSaveStudent', { student: { hoTen: 'Em Cũ ' + x, lop: '12Z1', ngaySinh: '01/01/2008' } })).id);
  const data = g._sheets.ThanhTich._data();
  data.splice(0, data.length, ['Mã HS', 'Nhân vật', 'Tổng XP', 'Ngày', 'XP trong ngày', 'Bộ đếm ngày (JSON)', 'Tuần (thứ Hai)', 'XP tuần này', 'XP tuần trước', 'Cập nhật']);
  data.push([ids[0], 'meo', 300, w.today(), 0, '{}', w.wk(), 0, 10, '']);
  clearCache(g);
  const r = ok(w.admin('adminCanNhac', { lop: '12Z1' }));
  assert.strictEqual(r.tong, 2);
  const h = ok(w.admin('adminHocSinhChuoi', { id: ids[0] }));
  assert.strictEqual(h.chuoi, 0); assert.strictEqual(h.lich.length, 28);
  // không còn trang ThanhTich
  const ss = g.SpreadsheetApp.getActiveSpreadsheet();
  ss.deleteSheet(ss.getSheetByName('ThanhTich')); clearCache(g);
  ok(w.admin('adminCanNhac', { lop: '' }));
  ok(w.admin('adminHocSinhChuoi', { id: ids[1] }));
});

t('G JSON hỏng ở chuoiMat / tuanThe / ngayHoc sai dạng → đọc vẫn được, nộp bài vẫn thành công', () => {
  const w = world();
  const eid = w.makeExam();
  w.exam(eid); w.next();
  const data = w.g._sheets.ThanhTich._data();
  const H = data[0], row = data.find((r) => r[0] === 'HS0001');
  row[H.indexOf('Chuỗi vừa tắt lửa (JSON)')] = '{so:';
  row[H.indexOf('Tuần đã phát thẻ')] = 'thứ hai';
  row[H.indexOf('Ngày học cuối')] = '09/12/2026';
  row[H.indexOf('Thẻ giữ lửa còn')] = 'nhiều';
  clearCache(w.g);
  const v = w.view();
  assert.ok(v);
  const r = w.exam(eid);
  assert.ok(r.id); assert.ok(r.xp.chuoi);
});

/* ================= H. adminCanNhac — ngưỡng ================= */
function lop(w, ten) {
  const mk = (hoTen) => ok(w.admin('adminSaveStudent', { student: { hoTen, lop: ten || '12K1', ngaySinh: '01/01/2008' } })).id;
  return mk;
}
const lyOf = (r, id) => { const h = r.hocSinh.find((x) => x.id === id); return h ? Object.fromEntries(h.lyDo.map((l) => [l.ma, l.so])) : null; };

t('H VANG biên: đúng N ngày → có; N−1 ngày → không; ngày nghỉ chung không đếm vào số ngày vắng', () => {
  const w = world();
  const mk = lop(w), today = w.today(), wk = w.wk();
  const a = mk('Biên Ba'), b = mk('Biên Hai'), c = mk('Có Nghỉ');
  w.setCh(a, { so: 1, max: 1, ngayHoc: w.add(today, -3), the: 1, tuanThe: wk, lich: {} });
  w.setCh(b, { so: 1, max: 1, ngayHoc: w.add(today, -2), the: 1, tuanThe: wk, lich: {} });
  w.setCh(c, { so: 1, max: 1, ngayHoc: w.add(today, -4), the: 1, tuanThe: wk, lich: {} });
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(today, -2)) + '-' + vnDate(w.add(today, -1)) });
  const r = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  // Bản sửa sau soát (G-5): VANG đếm ngày lỡ đã qua (tới hôm qua), bỏ ngày nghỉ chung — chữ đặc tả §5 là "tới hôm nay".
  // c: học -4 → lỡ -3 (−2, −1 nghỉ) = 1 ngày; a: 0; b: 0 → không ai
  assert.strictEqual(lyOf(r, a), null); assert.strictEqual(lyOf(r, b), null); assert.strictEqual(lyOf(r, c), null);
  w.set({ CHUOI_NGAY_NGHI: '' });
  const r2 = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  assert.strictEqual(lyOf(r2, c).VANG, 3, 'học 4 ngày trước: lỡ 3 ngày (−3..−1) → đúng ngưỡng 3');
  assert.strictEqual(lyOf(r2, a), null, 'học 3 ngày trước: lỡ 2 ngày < 3');
  assert.strictEqual(lyOf(r2, b), null);
});

t('H cài đặt ngưỡng sai/biên: NHAC_SAU_NGAY "abc"/1/15/-3/2.5 → 3; 2 và 14 dùng được; NHAC_XP_TUAN 0 → tắt XP_THAP; NHAC_MAT_CHUOI "x" → 5', () => {
  const w = world();
  const cd = w.g._sheets.CaiDat._data();
  const setRaw = (k, v) => { cd.find((x) => x[0] === k)[1] = v; clearCache(w.g); };
  const cdOf = () => ok(w.admin('adminCanNhac', { lop: '' })).caiDat;
  for (const bad of ['abc', '1', '15', '-3', '2.5', ' ', '1e1']) { setRaw('NHAC_SAU_NGAY', bad); assert.strictEqual(cdOf().sauNgay, 3, 'NHAC_SAU_NGAY=' + bad); }
  setRaw('NHAC_SAU_NGAY', '2'); assert.strictEqual(cdOf().sauNgay, 2);
  setRaw('NHAC_SAU_NGAY', '14'); assert.strictEqual(cdOf().sauNgay, 14);
  setRaw('NHAC_XP_TUAN', '0'); assert.strictEqual(cdOf().xpTuan, 0);
  setRaw('NHAC_XP_TUAN', '-1'); assert.strictEqual(cdOf().xpTuan, 50);
  setRaw('NHAC_MAT_CHUOI', 'x'); assert.strictEqual(cdOf().matChuoi, 5);
  // lưu qua trang Cài đặt: giá trị sai có bị chặn không?
  const s = w.admin('adminSaveSettings', { settings: { NHAC_SAU_NGAY: '99' } });
  console.log('      (ghi nhận) lưu NHAC_SAU_NGAY=99 qua adminSaveSettings → ' + (s.ok ? 'được lưu, máy chủ dùng ' + cdOf().sauNgay : 'bị từ chối: ' + s.error));
});

t('H XP_THAP biên (THANH_TICH_TU cũ): 49 → có; 50 → không; NHAC_XP_TUAN 0 → không ai; THANH_TICH_TU = thứ Hai tuần trước → xét, = thứ Ba tuần trước → không', () => {
  const w = world();
  const mk = lop(w), today = w.today(), wk = w.wk(), prev = w.g.xpPrevWeek_(wk);
  const a = mk('Xp Bốn Chín'), b = mk('Xp Năm Mươi');
  w.setCh(a, { so: 3, max: 3, ngayHoc: today, the: 1, tuanThe: wk, lich: {} }, { tuan: prev, xpTuan: 49 });
  w.setCh(b, { so: 3, max: 3, ngayHoc: today, the: 1, tuanThe: wk, lich: {} }, { tuan: prev, xpTuan: 50 });
  const props = w.g.PropertiesService.getScriptProperties();
  props.setProperty('THANH_TICH_TU', prev);
  let r = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  assert.strictEqual(lyOf(r, a).XP_THAP, 49); assert.strictEqual(lyOf(r, b), null);
  props.setProperty('THANH_TICH_TU', w.add(prev, 1));
  r = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  assert.strictEqual(lyOf(r, a), null, 'XP chưa chạy trọn tuần trước');
  props.setProperty('THANH_TICH_TU', '2020-01-06');
  w.set({ NHAC_XP_TUAN: '0' });
  r = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  assert.strictEqual(lyOf(r, a), null);
});

t('H KHEP biên: khép 5 ngày → có, 4 → không (ngưỡng 5); khép > 7 ngày trước → không; em đã học lại sau khi khép → không (soát G-4)', () => {
  const w = world();
  const mk = lop(w), today = w.today(), wk = w.wk();
  const a = mk('Đã Học Lại'), b = mk('Khép Bốn'), c = mk('Khép Lâu'), d = mk('Khép Năm');
  w.setCh(a, { so: 1, max: 9, ngayHoc: today, the: 1, tuanThe: wk, lich: {}, mat: { so: 9, ngay: w.add(today, -2) } });
  w.setCh(b, { so: 4, max: 4, ngayHoc: w.add(today, -4), the: 0, tuanThe: wk, lich: {} });
  w.setCh(c, { so: 9, max: 9, ngayHoc: w.add(today, -12), the: 0, tuanThe: wk, lich: {} }); // khép ngày −9
  w.setCh(d, { so: 5, max: 6, ngayHoc: w.add(today, -4), the: 0, tuanThe: wk, lich: {} });   // khép ngày −1
  const r = ok(w.admin('adminCanNhac', { lop: '12K1' }));
  assert.strictEqual(lyOf(r, a), null, 'em đã mở chuỗi mới hôm nay');
  assert.deepStrictEqual(lyOf(r, b), { VANG: 3 }, 'chuỗi 4 < ngưỡng 5: chỉ VANG');
  assert.strictEqual(lyOf(r, c).KHEP, undefined, 'khép quá 7 ngày'); assert.strictEqual(lyOf(r, c).VANG, 11);
  assert.strictEqual(lyOf(r, d).KHEP, 5); assert.strictEqual(lyOf(r, d).VANG, 3);
  const hd = r.hocSinh.find((x) => x.id === d);
  assert.strictEqual(hd.chuoi, 0); assert.strictEqual(hd.kyLuc, 6);
  // thứ tự: VANG lâu nhất trước (c 11), rồi d/b (3; cùng số → theo tên)
  assert.strictEqual(r.hocSinh[0].id, c);
});

t('H lớp "" = tất cả lớp; lớp lạ → danh sách rỗng; em đã nghỉ học (không active) không có; không có PIN/email', () => {
  const w = world();
  const mk1 = lop(w, '12Q1'), mk2 = lop(w, '12Q2');
  const a = mk1('Lớp Một'), b = mk2('Lớp Hai');
  const all = ok(w.admin('adminCanNhac', { lop: '' }));
  assert.ok(all.hocSinh.some((h) => h.id === a) && all.hocSinh.some((h) => h.id === b));
  const none = ok(w.admin('adminCanNhac', { lop: 'KHÔNG CÓ' }));
  assert.strictEqual(none.tong, 0); assert.deepStrictEqual(none.hocSinh, []);
  const js = JSON.stringify(all);
  assert.ok(!/"pin"|"email"|"matKhau"/i.test(js));
});

/* ================= I. adminNhac ================= */
t('I 60 em → được (id không tồn tại vào boQua); 61 em → lỗi; ids trùng tính một', () => {
  const w = world();
  const ids60 = Array.from({ length: 60 }, (_, i) => i === 0 ? 'HS0001' : 'HSX' + i);
  const r = ok(w.admin('adminNhac', { ids: ids60, noiDung: 'Chào {ten}', kenh: 'CHEP' }));
  assert.strictEqual(r.gui, 1); assert.strictEqual(r.boQua.length, 59);
  assert.match(err(w.admin('adminNhac', { ids: ids60.concat(['HSX61']), noiDung: 'x', kenh: 'CHEP' })), /60/);
  const r2 = ok(w.admin('adminNhac', { ids: Array(61).fill('HS0001'), noiDung: 'Trùng {ten}', kenh: 'CHEP' }));
  assert.strictEqual(r2.gui, 1);
});

t('I HTML bị bỏ: <script>, <img onerror>, thẻ lồng; ký tự < > lẻ giữ nguyên (sau sửa G-K3); {ten} thay mọi chỗ; 300 ký tự tính SAU khi thay tên', () => {
  const w = world();
  const g = w.g;
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: '<script>alert(1)</script>{ten} <img src=x onerror=alert(2)>ơi, {ten} nhé <b>x</b> 1<2 >', kenh: 'CHEP' }));
  const nd = w.table('LoiNhac').slice(-1)[0]['Lời nhắc'];
  assert.ok(!/<[a-z\/]/i.test(nd), 'không còn thẻ: ' + nd);
  assert.ok(/1<2 >/.test(nd), 'G-K3: chữ thường "1<2 >" giữ nguyên: ' + nd);
  assert.ok(!/onerror|<script/i.test(nd), nd);
  assert.ok(!/\{ten\}/.test(nd), 'thay hết {ten}: ' + nd);
  console.log('      (ghi nhận) sau lọc: "' + nd + '"');
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: '{ten}'.repeat(100), kenh: 'CHEP' }));
  assert.ok(w.table('LoiNhac').slice(-1)[0]['Lời nhắc'].length <= 300);
  assert.match(err(w.admin('adminNhac', { ids: ['HS0001'], noiDung: '<b></b>   ', kenh: 'CHEP' })), /trống/);
  assert.ok(err(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'x', kenh: 'EMAIL' })));
  assert.ok(err(w.admin('adminNhac', { ids: [], noiDung: 'x', kenh: 'CHEP' })));
  assert.ok(err(w.admin('adminNhac', { ids: 'HS0001', noiDung: 'x', kenh: 'CHEP' })));
  void g;
});

t('I trùng trong ngày: WEB hai lần → boQua; CHEP rồi WEB cùng ngày → WEB vẫn gửi; WEB hôm qua → hôm nay gửi được; 23:59 & 00:01 là hai ngày', () => {
  const w = world();
  w.toVN(1, 23, 58);
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Chép', kenh: 'CHEP' }));
  const a = ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Web 1', kenh: 'WEB' }));
  assert.strictEqual(a.gui, 1);
  const b = ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Web 2', kenh: 'WEB' }));
  assert.strictEqual(b.gui, 0); assert.strictEqual(b.boQua[0].id, 'HS0001');
  g_tuaPhut(w, 3); // 00:01 hôm sau
  const c = ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Web 3', kenh: 'WEB' }));
  assert.strictEqual(c.gui, 1);
  assert.strictEqual(ok(w.call('bootstrap')).xp.nhac.noiDung, 'Web 3', 'hiện lời nhắc mới nhất');
});

t('I tên gọi {ten}: tên một chữ, tên có khoảng trắng thừa', () => {
  const w = world();
  const a = ok(w.admin('adminSaveStudent', { student: { hoTen: '  Nguyễn   Văn   Tùng  ', lop: '12T1', ngaySinh: '01/01/2008' } })).id;
  const b = ok(w.admin('adminSaveStudent', { student: { hoTen: 'Mai', lop: '12T1', ngaySinh: '01/01/2008' } })).id;
  const r = ok(w.admin('adminNhac', { ids: [a, b], noiDung: '{ten} ơi', kenh: 'CHEP' }));
  assert.deepStrictEqual(r.ds.map((x) => x.noiDung), ['Tùng ơi', 'Mai ơi']);
});

/* ================= J. nhacDaXem / quyền ================= */
t('J nhacDaXem: id của em khác → lỗi, không ghi; id rỗng → lỗi; id của chính em lần hai → không lỗi, không đổi giờ', () => {
  const w = world();
  const g = w.g;
  const other = ok(w.admin('adminSaveStudent', { student: { hoTen: 'Bạn Bên Cạnh', lop: '12A1', ngaySinh: '02/02/2008' } })).id;
  const tok2 = ok(g.call('loginPin', { studentId: other, pin: g.pinOf_(g.findStudent_(other)) })).token;
  ok(w.admin('adminNhac', { ids: ['HS0001', other], noiDung: 'Nhắc {ten}', kenh: 'WEB' }));
  const myId = ok(w.call('bootstrap')).xp.nhac.id;
  const hisId = ok(w.call('bootstrap', {}, tok2)).xp.nhac.id;
  assert.notStrictEqual(myId, hisId);
  assert.match(err(w.call('nhacDaXem', { id: hisId })), /Không tìm thấy/);
  assert.strictEqual(w.table('LoiNhac').find((r) => r['Mã'] === hisId)['Lúc em bấm ×'], '');
  assert.ok(ok(w.call('bootstrap', {}, tok2)).xp.nhac, 'lời nhắc của bạn còn nguyên');
  assert.ok(err(w.call('nhacDaXem', { id: '' })));
  assert.ok(err(w.call('nhacDaXem', { id: { $ne: 1 } })));
  ok(w.call('nhacDaXem', { id: myId }));
  const t1 = w.table('LoiNhac').find((r) => r['Mã'] === myId)['Lúc em bấm ×'];
  g_tuaPhut(w, 2);
  ok(w.call('nhacDaXem', { id: myId }));
  assert.strictEqual(w.table('LoiNhac').find((r) => r['Mã'] === myId)['Lúc em bấm ×'], t1);
  assert.strictEqual(ok(w.call('bootstrap')).xp.nhac, null);
});

t('J quyền: học sinh / không token / token hỏng gọi adminCanNhac, adminNhac, adminHocSinhChuoi → lỗi; giáo viên gọi nhacDaXem → lỗi', () => {
  const w = world();
  for (const a of ['adminCanNhac', 'adminNhac', 'adminHocSinhChuoi']) {
    const body = { lop: '', ids: ['HS0001'], noiDung: 'x', kenh: 'CHEP', id: 'HS0001' };
    assert.ok(err(w.call(a, body)), a + ' học sinh');
    assert.ok(err(w.g.call(a, body)), a + ' không token');
    assert.ok(err(w.g.call(a, Object.assign({ token: 'abc.def' }, body))), a + ' token hỏng');
  }
  assert.strictEqual(w.table('LoiNhac').length, 0, 'không ghi gì');
  w.login();
  assert.ok(err(w.g.call('nhacDaXem', { token: w.tTok, id: 'x' })));
});

t('J lời nhắc 7 ngày: 6 ngày 23 giờ vẫn hiện; 7 ngày 1 phút → hết; lời nhắc mới nhất được hiện', () => {
  const w = world();
  ok(w.admin('adminNhac', { ids: ['HS0001'], noiDung: 'Cũ', kenh: 'WEB' }));
  w.g._tua(6 * DAY + 23 * 3600e3); clearCache(w.g);
  assert.strictEqual(ok(w.call('xpMe')).nhac.noiDung, 'Cũ');
  w.g._tua(3600e3 + 60e3); clearCache(w.g);
  assert.strictEqual(ok(w.call('xpMe')).nhac, null);
});

/* ================= K. Chỉ đọc không ghi Sheet ================= */
t('K bootstrap/xpMe/adminCanNhac với tuanThe cũ (cần phát thẻ) KHÔNG ghi ThanhTich', () => {
  const w = world();
  w.setCh('HS0001', { so: 4, max: 4, ngayHoc: w.add(w.today(), -3), the: 0, tuanThe: w.add(w.wk(), -14), lich: {} });
  const snap = JSON.stringify(w.g._sheets.ThanhTich._data());
  w.g._resetStats();
  ok(w.call('bootstrap')); ok(w.call('xpMe'));
  ok(w.admin('adminCanNhac', { lop: '' })); ok(w.admin('adminHocSinhChuoi', { id: 'HS0001' }));
  assert.strictEqual(JSON.stringify(w.g._sheets.ThanhTich._data()), snap);
  assert.ok(!w.g._stats.writes.ThanhTich, 'số lần ghi ThanhTich: ' + w.g._stats.writes.ThanhTich);
});

t('K lichHoc chỉ giữ 42 ngày; lịch gửi giao diện 28 ô, ô đầu thứ Hai, hôm nay chưa học = f; thangNay đếm đúng', () => {
  const w = world();
  const today = w.today();
  const lich = {};
  for (let i = 1; i <= 50; i++) lich[w.add(today, -i)] = 'h';
  w.setCh('HS0001', { so: 50, max: 50, ngayHoc: w.add(today, -1), the: 1, tuanThe: w.wk(), lich });
  const v = w.view();
  assert.strictEqual(v.lich.length, 28);
  assert.strictEqual(new Date(v.lich[0].ngay + 'T00:00:00Z').getUTCDay(), 1);
  assert.strictEqual(v.lich.find((x) => x.ngay === today).loai, 'f');
  w.hoc();
  const c = w.ch();
  const keys = Object.keys(c.lich).sort();
  assert.ok(keys.length <= 42, 'giữ ' + keys.length + ' ngày');
  assert.strictEqual(keys[0], w.add(today, -41));
  const v2 = w.view();
  assert.strictEqual(v2.thangNay, keys.filter((d) => d.slice(0, 7) === today.slice(0, 7)).length);
});

console.log('\n' + passed + ' đạt, ' + failed + ' không đạt' + (fails.length ? '\nKhông đạt: ' + fails.join(' | ') : ''));
