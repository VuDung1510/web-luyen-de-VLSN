// Kiểm thử độc lập Pha 13 (vai Kiểm thử) — ca biên của nhóm học: lửa nhóm, mục tiêu tuần + thưởng, cổ vũ,
// mã mời, rời/đổi nhóm, lệnh giáo viên, công tắc, RIÊNG TƯ.
// Chạy: node tests/pha13-kiem-thu.test.js   (ONLY=chuỗi-con để chạy một phần)
// Viết theo đặc tả docs/spec/pha-13-nhom-hoc.md (Q1–Q8, §1–§7). Chỉ đọc Code.gs để tra tên action, tham số, tên cột.
// Dữ liệu tự soạn ("Câu thử", tên giả), không có PIN/mật khẩu thật (PIN mẫu của gas-shim, mật khẩu quản trị đọc từ Sheet giả).
const assert = require('assert');
const vm = require('vm');
const { createContext } = require('./gas-shim');

let passed = 0, failed = 0, noted = 0;
const fails = [];
/** Ghi nhận (mức G): lệch đặc tả nhỏ, không tính là phép thử hỏng — in ra để đưa vào báo cáo. */
function note(cond, msg) { if (!cond) { noted++; console.log('    ⚠ GHI NHẬN: ' + msg); } }
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; fails.push(name); console.error('  ✗ ' + name + '\n    ' + String(e.stack || e).split('\n').slice(0, 6).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi, nhận: ' + JSON.stringify(r).slice(0, 200)); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3, VN = 7 * 3600e3;
const J = (x) => JSON.parse(JSON.stringify(x));
const vnDate = (d) => d.split('-').reverse().join('/');

function patchClock(g) {
  vm.runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
// Xóa đệm (như hết hạn) nhưng giữ khóa chống trùng XP và bộ đếm sai mã mời (hai thứ có TTL riêng).
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^(xpo_|nhsai_)/.test(k)) delete g._cache[k]; });

/** Thế giới thử: giáo viên, HS0001 (PIN mẫu của shim) lớp 12A1, đề "Câu thử" 8 câu. */
function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; return w.tTok; };
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.A = { id: 'HS0001', get tok() { return w.sTok; } };
  w.set = (o) => { w.login(); const r = ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); clearCache(g); return r; };
  w.set(Object.assign({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG' }, opts.set || {}));
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.admin = (a, b) => { w.login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  /** Thêm học sinh giả, trả { id, tok } (đăng nhập lại bằng w.re). */
  w.hs = (hoTen, lop) => {
    w.login();
    const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id;
    const h = { id };
    w.re(h); return h;
  };
  w.re = (h) => { if (h.id === 'HS0001') { w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token; return h; } h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.reAll = (...hs) => { w.re(w.A); hs.forEach((h) => w.re(h)); };
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B'), tn(7, 'C'), tn(8, 'D')];
  w.makeExam = () => { w.login(); return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: 'Đề kiểm thử 13', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, questions: w.qs })).id; };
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
  w.add = (d, n) => g.nvAddDays_(d, n);
  w.dow = () => new Date(w.now() + VN).getUTCDay();
  /** Tới n ngày sau, h:m giờ VN (đi tới). */
  w.toVN = (n, h, m) => {
    const vn = new Date(w.now() + VN);
    const mid = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - VN;
    const dich = mid + n * DAY + (h * 60 + m) * 60e3;
    assert.ok(dich > w.now(), 'chỉ tua tới');
    g._tua(dich - w.now()); clearCache(g);
  };
  w.next = (n = 1) => w.toVN(n, 1, 0);
  w.toDow = (dow) => { do w.next(); while (w.dow() !== dow); };
  /** Ô lịch "h" của một em cho hôm nay (một ngày học), không cộng gì khác. */
  w.hoc = (sid, d) => {
    g.__MEMO();
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now), day = d || w.today();
    s.ch.lich[day] = 'h'; if (!s.ch.ngayHoc || s.ch.ngayHoc < day) s.ch.ngayHoc = day;
    g.xpSave_(sid, row, s, now); clearCache(g);
  };
  /** Ghi thẳng bộ đếm tuần nhóm (tuần này) của một em. */
  w.setTn = (sid, o) => {
    g.__MEMO();
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    Object.assign(s.tn, o); g.xpSave_(sid, row, s, now); clearCache(g);
  };
  w.setXp = (sid, o) => {
    g.__MEMO();
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    Object.assign(s, o); g.xpSave_(sid, row, s, now); clearCache(g);
  };
  w.v = (h) => ok(w.call('nhomCuaEm', {}, h ? h.tok : undefined));
  w.me = (h) => ok(w.call('xpMe', {}, h ? h.tok : undefined));
  w.log = (sid) => w.table('NhatKyXP').filter((x) => x['Loại'] === 'NHOM_TUAN' && (!sid || x['Mã HS'] === sid));
  w.nhomRow = (gid) => w.table('Nhom').find((r) => !gid || r['Mã nhóm'] === gid);
  /** Khóa / mở khóa tài khoản một em. */
  w.khoa = (sid, on) => {
    w.login(); const k = g.findStudent_(sid);
    ok(g.call('adminSaveStudent', { token: w.tTok, student: { id: k.id, hoTen: k.hoTen, lop: k.lop, ngaySinh: '02/02/2008', trangThai: on === false ? 'HOAT_DONG' : 'KHOA' } }));
    clearCache(g);
  };
  return w;
}
/** Nhóm của HS0001 (lập, tên `ten`) + k bạn cùng lớp vào bằng mã. */
function nhom(w, k, ten, ho) {
  const v = ok(w.call('nhomTao', { ten: ten || 'Photon' }));
  const ban = [];
  for (let i = 0; i < k; i++) { const b = w.hs((ho || 'Bạn Thử') + ' ' + 'BCDEFG'[i]); ok(w.call('nhomVao', { ma: v.ma }, b.tok)); ban.push(b); }
  return { gid: v.id, ma: v.ma, ban };
}

console.log('Pha 13 — Kiểm thử độc lập (ca biên):');

/* ================= A. Lửa nhóm ================= */
for (const n of [2, 3, 4]) {
  t(`A1 nhóm ${n} bạn: cần ⌈${n}/2⌉ = ${Math.ceil(n / 2)} bạn học; ít hơn thì chưa đạt (chưa lỡ), đủ thì đạt`, () => {
    const w = world();
    const { ban } = nhom(w, n - 1);
    const ids = ['HS0001'].concat(ban.map((b) => b.id));
    const can = Math.ceil(n / 2);
    for (let k = 0; k <= n; k++) {
      if (k > 0) w.hoc(ids[k - 1]);
      const v = w.v();
      assert.strictEqual(v.lua.can, can, 'can');
      assert.strictEqual(v.lua.homNay, k, 'homNay');
      assert.strictEqual(v.lua.datHomNay, k >= can, 'datHomNay k=' + k);
      assert.strictEqual(v.lua.so, k >= can ? 1 : 0, 'so k=' + k);
      assert.strictEqual(v.lua.tat, false, 'chưa đủ thì chưa lỡ');
    }
  });
}

t('A2 lỡ 1, lỡ 2 vẫn giữ (ngày cuối báo "cuoi"), ngày lỡ thứ 3 tắt; kỷ lục giữ; học lại → 1', () => {
  const w = world();
  nhom(w, 1);
  w.hoc('HS0001'); assert.strictEqual(w.v().lua.so, 1);
  w.next(); w.reAll(); w.hoc('HS0001'); assert.strictEqual(w.v().lua.so, 2);
  w.next(2); w.reAll(); // hôm qua lỡ (1), hôm nay chưa học
  let v = w.v(); assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.cuoi], [2, false, false], 'lỡ 1');
  w.next(); w.reAll();
  v = w.v(); assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.cuoi], [2, false, true], 'lỡ 2: ngày cuối');
  w.hoc('HS0001'); v = w.v(); assert.strictEqual(v.lua.so, 3, 'học ở ngày cuối → giữ +1');
  w.next(4); w.reAll(); // lỡ 3 ngày
  v = w.v(); assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.max], [0, true, 3], 'lỡ 3: tắt, kỷ lục 3');
  w.hoc('HS0001'); v = w.v();
  assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.max], [1, false, 3], 'học lại → 1');
});

t('A3 ngày nghỉ chung chen giữa: 3 ngày nghỉ + 2 ngày lỡ thật → vẫn giữ; ngày nghỉ không cộng lửa', () => {
  const w = world();
  nhom(w, 1);
  w.hoc('HS0001');
  const d0 = w.today();
  w.set({ CHUOI_NGAY_NGHI: vnDate(w.add(d0, 1)) + '-' + vnDate(w.add(d0, 3)) });
  w.next(6); w.reAll(); // d1–d3 nghỉ, d4–d5 lỡ, hôm nay d6
  let v = w.v();
  assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.cuoi], [1, false, true]);
  w.hoc('HS0001'); v = w.v(); assert.strictEqual(v.lua.so, 2);
});

t('A4 đổi thành viên giữa chừng: bạn rời → ngày trước giữ, hôm nay tính theo nhóm mới (n=2 cần 1)', () => {
  const w = world();
  const { ban } = nhom(w, 2);
  const [b, c] = ban;
  w.hoc('HS0001'); w.hoc(b.id);
  assert.strictEqual(w.v().lua.so, 1);
  w.next(); w.reAll(b, c);
  w.hoc('HS0001');
  let v = w.v(); assert.deepStrictEqual([v.lua.so, v.lua.homNay, v.lua.can, v.lua.datHomNay], [1, 1, 2, false], 'nhóm 3: 1/3 chưa đủ');
  ok(w.call('nhomRoi', {}, c.tok));
  v = w.v(); assert.deepStrictEqual([v.n, v.lua.can, v.lua.so, v.lua.datHomNay], [2, 1, 2, true], 'sau khi C rời: hôm nay đạt theo nhóm 2 bạn');
  assert.strictEqual(w.nhomRow()['Ngày đổi thành viên'], w.today());
});

t('A5 bạn vào nhóm đã có lửa: các ngày cũ không tính lại bằng lịch của bạn mới; chuỗi tiếp tục', () => {
  const w = world();
  const { ma, ban } = nhom(w, 1);
  const moi = w.hs('Bạn Vào Sau');
  // bạn mới học 3 ngày qua (lúc chưa vào nhóm), nhóm cũ học được 1 ngày rồi lỡ 2
  w.hoc('HS0001'); w.hoc(moi.id);
  assert.strictEqual(w.v().lua.so, 1);
  w.next(); w.hoc(moi.id); w.next(); w.hoc(moi.id); w.reAll(ban[0], moi);
  ok(w.call('nhomVao', { ma }, moi.tok));
  const v = w.v();
  assert.strictEqual(v.n, 3);
  assert.strictEqual(v.lua.homNay, 1); // chỉ bạn mới học hôm nay; nhóm 3 cần 2
  assert.deepStrictEqual([v.lua.so, v.lua.tat, v.lua.cuoi], [1, false, false], 'ngày lỡ cũ không bị lấp bằng lịch của bạn mới');
  void ban;
});

t('A6 nhóm 1 bạn: không có lửa, không có mục tiêu; chọn mục tiêu → lỗi; bạn còn lại sau khi bạn kia rời cũng vậy', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  ok(w.call('nhomRoi', {}, ban[0].tok));
  w.hoc('HS0001');
  const v = w.v();
  assert.strictEqual(v.n, 1); assert.strictEqual(v.lua, null); assert.strictEqual(v.mucTieu, null);
  assert.match(err(w.call('nhomMucTieu', { loai: 'BAI' })), /ít nhất 2 bạn/);
  const s = w.me();
  assert.ok(s.nhom && s.nhom.n === 1 && s.nhom.homNay === undefined, 'trang chủ: nhóm 1 bạn không có k/n');
});

t('A7 bài nộp thật: bài nghiêm túc của 1/2 bạn → ngày giữ lửa; bài không nghiêm túc (1 câu, 1 phút) → không', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  const eid = w.makeExam();
  w.reAll(ban[0]);
  w.exam(eid, {}, ban[0].tok);
  let v = w.v(); assert.deepStrictEqual([v.lua.homNay, v.lua.so], [1, 1]);
  w.next(); w.reAll(ban[0]);
  w.exam(eid, { n: 1, dung: 1, phut: 1 }, ban[0].tok);
  v = w.v(); assert.deepStrictEqual([v.lua.homNay, v.lua.datHomNay], [0, false]);
  assert.strictEqual(v.ban.find((x) => x.id === ban[0].id).homNay, false, 'ô của bạn: "Chưa học"');
});

t('A8 tắt CHO_NHOM 2 ngày, cả nhóm vẫn học → bật lại thấy lửa tính đủ (từ lichHoc)', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  w.hoc('HS0001'); assert.strictEqual(w.v().lua.so, 1);
  w.set({ CHO_NHOM: 'KHONG' });
  w.next(); w.hoc(ban[0].id); w.next(); w.hoc('HS0001');
  w.reAll();
  assert.match(err(w.call('nhomCuaEm')), /tắt/);
  w.set({ CHO_NHOM: 'CO' });
  assert.strictEqual(w.v().lua.so, 3);
});

t('A9 em bị khóa: không tính vào n (cần ⌈3/2⌉ = 2) nhưng vẫn giữ chỗ; bạn thứ 5 không vào được', () => {
  const w = world();
  const { ma, ban } = nhom(w, 3);
  w.khoa(ban[2].id);
  w.re(w.A);
  const v = w.v();
  assert.deepStrictEqual([v.n, v.lua.can, v.ban.length], [3, 2, 3]);
  const e = w.hs('Bạn Thứ Năm');
  assert.match(err(w.call('nhomVao', { ma }, e.tok)), /đủ 4/);
});

/* ================= B. Mục tiêu tuần ================= */
for (const n of [2, 3, 4]) {
  t(`B1 nhóm ${n} bạn: mức NGAY ${3 * n} · BAI ${4 * n} · SUA ${6 * n}; đổi qua lại khi tiến độ 0`, () => {
    const w = world();
    w.toDow(1); // lập nhóm thứ Hai: mức cả tuần (thầy chốt 11/12: tuần lập nhóm giữa tuần tính theo ngày còn lại)
    nhom(w, n - 1);
    let v = w.v();
    assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.chon, v.mucTieu.doiDuoc], ['NGAY', 3 * n, false, true], 'mặc định');
    for (const [loai, h] of [['SUA', 6], ['BAI', 4], ['NGAY', 3], ['SUA', 6]]) {
      v = ok(w.call('nhomMucTieu', { loai }));
      assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.chon], [loai, h * n, true], loai);
    }
    assert.match(err(w.call('nhomMucTieu', { loai: 'ngay' })), /không hợp lệ/);
    assert.match(err(w.call('nhomMucTieu', {})), /không hợp lệ/);
  });
}

t('B2 tiến độ > 0: đổi loại → lỗi; bạn cùng nhóm cũng không đổi được', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 1);
  ok(w.call('nhomMucTieu', { loai: 'BAI' }));
  w.setTn(ban[0].id, { bai: 1 });
  const v = w.v();
  assert.deepStrictEqual([v.mucTieu.tienDo, v.mucTieu.doiDuoc], [1, false]);
  assert.match(err(w.call('nhomMucTieu', { loai: 'NGAY' })), /đã bắt đầu/);
  w.re(ban[0]);
  assert.match(err(w.call('nhomMucTieu', { loai: 'SUA' }, ban[0].tok)), /đã bắt đầu/);
});

t('B3 bạn vào giữa tuần (nhóm đã có tiến độ, mục tiêu mặc định): chọn lại đúng loại đang có không được làm mức tăng', () => {
  const w = world();
  w.toDow(1); // lập nhóm thứ Hai: mức cả tuần (thầy chốt 11/12: tuần lập nhóm giữa tuần tính theo ngày còn lại)
  const { ma } = nhom(w, 2);
  w.setTn('HS0001', { ngay: 2 });
  const d = w.hs('Bạn Thứ Tư');
  ok(w.call('nhomVao', { ma }, d.tok));
  let v = w.v();
  assert.deepStrictEqual([v.n, v.mucTieu.muc], [4, 9], 'giữ mức 9 khi bạn thứ 4 vào');
  // bấm lại "Ngày học" (loại đang có; giao diện cũ trên tab khác, hoặc gọi thẳng API)
  // Giao diện không cho bấm nút đang chọn và ẩn nút khi tiến độ > 0, nên chỉ gặp khi gọi thẳng API.
  const r = w.call('nhomMucTieu', { loai: 'NGAY' });
  v = r.ok ? r.data : w.v();
  assert.ok(v.mucTieu.muc === 9, 'G-KT1: gọi nhomMucTieu đúng loại đang có (tiến độ > 0) làm mức mặc định đã chốt tăng ' + 9 + ' → ' + v.mucTieu.muc);
});

t('B4 đổi tuần đúng nửa đêm Chủ nhật → thứ Hai (giờ VN): 23:59 còn tuần cũ; 00:01 về 0, mục tiêu về mặc định', () => {
  const w = world();
  w.toDow(6);
  const { ban } = nhom(w, 1);
  ok(w.call('nhomMucTieu', { loai: 'BAI' }));
  w.setTn('HS0001', { bai: 3 }); w.setTn(ban[0].id, { bai: 2 });
  w.toVN(1, 23, 59); // Chủ nhật 23:59
  assert.strictEqual(w.dow(), 0);
  w.reAll(ban[0]);
  let v = w.v();
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.tienDo, v.mucTieu.conNgay], ['BAI', 5, 0]);
  w.g._tua(2 * 60e3); clearCache(w.g); // 00:01 thứ Hai
  assert.strictEqual(w.dow(), 1);
  v = w.v();
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.tienDo, v.mucTieu.doiDuoc, v.mucTieu.chon], ['NGAY', 6, 0, true, false]);
  assert.ok(v.ban.every((x) => x.gop === 0), 'đóng góp từng bạn về 0');
});

t('B5 thưởng chỉ cho bạn có góp ĐÚNG loại mục tiêu: góp ngày học khi mục tiêu là "bài" → không có', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 2);
  const [b, c] = ban;
  ok(w.call('nhomMucTieu', { loai: 'BAI' })); // 12 bài
  w.setTn('HS0001', { bai: 6 }); w.setTn(b.id, { bai: 6 }); w.setTn(c.id, { ngay: 3, bai: 0 });
  w.reAll(b, c);
  assert.ok(w.me().nhomThuong, 'A có');
  assert.ok(w.me(b).nhomThuong, 'B có');
  assert.ok(!w.me(c).nhomThuong, 'C góp 0 bài → không');
  assert.strictEqual(w.log().length, 2);
  assert.strictEqual(w.log(c.id).length, 0);
});

t('B6 nhận được tới hết tuần sau; sang tuần sau nữa thì hết; mỗi tuần một lần (đạt 2 tuần liền → 2 lần)', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 2);
  const [b, c] = ban;
  w.setTn('HS0001', { ngay: 3 }); w.setTn(b.id, { ngay: 3 }); w.setTn(c.id, { ngay: 3 }); // 9/9, chưa ai mở web
  w.toDow(3); w.reAll(b, c);
  // A mở web ngay tuần này
  let s = w.me(); assert.ok(s.nhomThuong && !s.nhomThuong[0].tuanTruoc);
  w.toDow(1); w.reAll(b, c);
  // tuần sau: B mở lần đầu → nhận thưởng tuần trước
  s = w.me(b); assert.ok(s.nhomThuong && s.nhomThuong[0].tuanTruoc === true, 'B nhận tuần trước');
  // tuần này cả nhóm lại đạt: A nhận thêm một lần nữa (tuần khác)
  w.setTn('HS0001', { ngay: 3 }); w.setTn(b.id, { ngay: 3 }); w.setTn(c.id, { ngay: 3 });
  w.reAll(b, c);
  w.me(); w.me();
  assert.strictEqual(w.log('HS0001').length, 2, 'A: 2 tuần → 2 lần');
  w.toDow(1); w.toDow(1); w.reAll(b, c);
  // C chưa từng mở web: tuần đạt đầu tiên đã quá "hết tuần sau"
  s = w.me(c);
  assert.strictEqual(w.log(c.id).length, 0, 'C quá hạn → không nhận');
});

t('B7 +30 ngoài trần ngày: em đã chạm trần, nộp bài làm nhóm đạt → vẫn +30 (cong có NHOM_TUAN)', () => {
  const w = world({ set: { XP_TRAN_NGAY: '20' } });
  w.toDow(2);
  const { ban } = nhom(w, 1);
  ok(w.call('nhomMucTieu', { loai: 'BAI' })); // 8
  w.setTn(ban[0].id, { bai: 7 });
  w.setXp('HS0001', { xpNgay: 500 });
  const eid = w.makeExam();
  w.re(w.A);
  const x0 = Number(w.tt()['Tổng XP']);
  const r = w.exam(eid);
  const cong = (r.xp.cong || []).find((x) => x.ma === 'NHOM_TUAN');
  assert.ok(cong && cong.xp === 30, 'có +30: ' + JSON.stringify(r.xp.cong));
  assert.ok(Number(w.tt()['Tổng XP']) >= x0 + 30);
  assert.ok(r.xp.nhom && r.xp.nhom.thuong.length === 1);
});

t('B8 không nhận 2 lần: xpMe ×2 + nộp bài + đổi sang nhóm khác cũng đã đạt (mang số theo) → chỉ 1 dòng NHOM_TUAN tuần này', () => {
  const w = world();
  w.toDow(2);
  const g1 = nhom(w, 1, 'Photon');
  w.setTn('HS0001', { ngay: 3 }); w.setTn(g1.ban[0].id, { ngay: 3 });
  w.re(w.A);
  w.me(); w.me();
  const eid = w.makeExam(); w.exam(eid);
  assert.strictEqual(w.log('HS0001').length, 1);
  // nhóm thứ hai cùng lớp đã đạt
  const x = w.hs('Chủ Nhóm Hai'), y = w.hs('Bạn Nhóm Hai');
  const g2 = ok(w.call('nhomTao', { ten: 'Proton' }, x.tok));
  ok(w.call('nhomVao', { ma: g2.ma }, y.tok));
  w.setTn(x.id, { ngay: 3 }); w.setTn(y.id, { ngay: 3 });
  w.re(w.A);
  ok(w.call('nhomRoi'));
  ok(w.call('nhomVao', { ma: g2.ma }));
  w.me(); w.exam(eid);
  assert.strictEqual(w.log('HS0001').length, 1, 'không "nhảy nhóm" để nhận lần 2');
});

t('B9 bạn rời sau khi nhóm đạt: "đạt" giữ cho người ở lại; bạn vào sau, góp 0 → không có', () => {
  const w = world();
  w.toDow(2);
  const { ma, ban } = nhom(w, 2);
  const [b, c] = ban;
  w.setTn('HS0001', { ngay: 1 }); w.setTn(b.id, { ngay: 4 }); w.setTn(c.id, { ngay: 4 });
  w.reAll(b, c);
  ok(w.call('nhomRoi', {}, b.tok));
  ok(w.call('nhomRoi', {}, c.tok));
  const d = w.hs('Bạn Vào Muộn');
  ok(w.call('nhomVao', { ma }, d.tok));
  w.re(w.A);
  assert.ok(w.me().nhomThuong, 'A (góp 1) vẫn nhận');
  assert.ok(!w.me(d).nhomThuong, 'D vào sau, góp 0 → không');
  const v = w.v();
  assert.strictEqual(v.mucTieu.dat, true);
  assert.ok(v.ganDay.some((r) => /đạt mục tiêu tuần/.test(r.t)));
});

t('B9b ghi nhận: bạn CÓ GÓP nhưng đã rời nhóm trước khi mở web thì không nhận +30', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 2);
  const [b, c] = ban;
  w.setTn('HS0001', { ngay: 3 }); w.setTn(b.id, { ngay: 3 }); w.setTn(c.id, { ngay: 3 });
  w.reAll(b, c);
  ok(w.call('nhomRoi', {}, c.tok));
  const s = w.me(c);
  // Đặc tả §3: "mỗi bạn có đóng góp ≥ 1 được +30" — ghi nhận hành vi hiện tại (không nhận) để báo giáo viên (G).
  assert.ok(!s.nhomThuong, 'hiện tại: C rời rồi thì không nhận');
  assert.strictEqual(w.log(c.id).length, 0);
});

t('B10 NHOM_XP_TUAN = 45 → +45; = 0 → không cộng XP', () => {
  const w = world({ set: { NHOM_XP_TUAN: '45' } });
  w.toDow(2);
  const { ban } = nhom(w, 1);
  w.setTn('HS0001', { ngay: 3 }); w.setTn(ban[0].id, { ngay: 3 });
  w.re(w.A);
  const x0 = Number(w.tt()['Tổng XP'] || 0);
  const s = w.me();
  assert.strictEqual(s.nhomThuong[0].xp, 45); assert.strictEqual(s.xp, x0 + 45);
  w.set({ NHOM_XP_TUAN: '0' });
  w.re(ban[0]);
  const x1 = Number(w.tt(ban[0].id)['Tổng XP'] || 0);
  assert.strictEqual(w.me(ban[0]).xp, x1);
});

t('B11 bộ đếm: "ngày" một lần mỗi ngày, "bài" chỉ bài nghiêm túc, đếm cả khi chưa có nhóm rồi mang theo khi vào', () => {
  const w = world();
  w.toDow(2);
  const eid = w.makeExam();
  w.re(w.A);
  w.exam(eid); w.exam(eid); w.exam(eid, { n: 1, dung: 1, phut: 1 });
  let tn = JSON.parse(w.tt()['Đếm tuần nhóm (JSON)']);
  assert.deepStrictEqual([tn.ngay, tn.bai], [1, 2], 'chưa có nhóm vẫn đếm');
  const x = w.hs('Chủ Nhóm');
  const v = ok(w.call('nhomTao', { ten: 'Plasma' }, x.tok));
  w.re(w.A);
  ok(w.call('nhomVao', { ma: v.ma }));
  const vv = w.v();
  assert.strictEqual(vv.ban.find((b) => b.toi).gop, 1, 'NGAY: mang 1 ngày theo');
  assert.strictEqual(vv.mucTieu.tienDo, 1);
  void tn;
});

t('B12 tuần trước: bạn mới vào hôm thứ Hai mang số tuần trước (học ở nhóm khác) → nhóm chưa từng đạt tuần trước có được tính "đạt" lùi không', () => {
  const w = world();
  w.toDow(2);
  const x = w.hs('Nhóm Y Một'), y = w.hs('Nhóm Y Hai');
  const gy = ok(w.call('nhomTao', { ten: 'Proton' }, x.tok)); ok(w.call('nhomVao', { ma: gy.ma }, y.tok));
  nhom(w, 1, 'Photon'); // A ở nhóm X
  w.setTn(x.id, { ngay: 1 }); w.setTn(y.id, { ngay: 1 }); w.setTn('HS0001', { ngay: 7 }); // Y: 2/6 tuần này — chưa đạt
  w.reAll(x, y);
  assert.ok(!w.me(x).nhomThuong, 'tuần này Y chưa đạt');
  w.toDow(1); w.reAll(x, y);
  ok(w.call('nhomRoi'));
  ok(w.call('nhomVao', { ma: gy.ma }));
  const sx = w.me(x);
  assert.ok(!sx.nhomThuong, 'N-KT1: nhóm Y chưa đạt mục tiêu tuần trước (2/6), nhưng sau khi A (7 ngày ở nhóm X) vào hôm thứ Hai, X được +30 "tuần trước" (' + JSON.stringify(sx.nhomThuong) + ')');
});

/* ================= C. Cổ vũ ================= */
t('C1 3 lượt/ngày, 1 lượt/bạn; 23:59 vẫn hết lượt, 00:01 hôm sau có lại', () => {
  const w = world();
  w.toDow(2); w.toVN(0, 22, 0);
  const { ban } = nhom(w, 3);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  assert.match(err(w.call('nhomCoVu', { den: ban[0].id, loai: 'LAMDE' })), /cổ vũ bạn này/);
  ok(w.call('nhomCoVu', { den: ban[1].id, loai: 'GIULUA' }));
  const v = ok(w.call('nhomCoVu', { den: ban[2].id, loai: 'HOCCUNG' }));
  assert.strictEqual(v.coVuCon, 0);
  w.toVN(0, 23, 59); w.re(w.A);
  assert.match(err(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' })), /đủ 3 lượt/);
  w.g._tua(2 * 60e3); clearCache(w.g);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  assert.strictEqual(w.v().coVuCon, 2);
});

t('C2 chỉ bạn cùng nhóm: khác nhóm, mã lạ, bạn bị khóa → lỗi; chữ tự do bị bỏ qua (chỉ lưu mã câu)', () => {
  const w = world();
  const { ban } = nhom(w, 2);
  const x = w.hs('Nhóm Khác Một'), y = w.hs('Nhóm Khác Hai');
  const g2 = ok(w.call('nhomTao', { ten: 'Proton' }, x.tok)); ok(w.call('nhomVao', { ma: g2.ma }, y.tok));
  w.re(w.A);
  assert.match(err(w.call('nhomCoVu', { den: x.id, loai: 'COLEN' })), /cùng nhóm/);
  assert.match(err(w.call('nhomCoVu', { den: 'HS9999', loai: 'COLEN' })), /cùng nhóm/);
  assert.match(err(w.call('nhomCoVu', { den: ban[0].id, loai: '<b>xin chào</b>' })), /không hợp lệ/);
  w.khoa(ban[1].id); w.re(w.A);
  assert.match(err(w.call('nhomCoVu', { den: ban[1].id, loai: 'COLEN' })), /cùng nhóm/);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN', cau: '<script>alert(1)</script>', noiDung: 'chữ tự do' }));
  const row = w.table('CoVu').slice(-1)[0];
  assert.ok(!JSON.stringify(row).includes('script') && !JSON.stringify(row).includes('tự do'), JSON.stringify(row));
  assert.strictEqual(row['Câu'], 'COLEN');
});

t('C3 trang chủ gộp tên 3 bạn (chỉ tên gọi), câu mới nhất; × chỉ ẩn của em; cổ vũ mới sau đó hiện lại', () => {
  const w = world();
  const { ban } = nhom(w, 3, 'Photon', 'Lê Văn');
  const [b, c, d] = ban;
  ok(w.call('nhomCoVu', { den: b.id, loai: 'COLEN' }));
  w.g._tua(60e3);
  ok(w.call('nhomCoVu', { den: b.id, loai: 'GIULUA' }, c.tok));
  w.g._tua(60e3);
  ok(w.call('nhomCoVu', { den: b.id, loai: 'LAMDE' }, d.tok));
  const s = w.me(b);
  assert.strictEqual(s.coVu.ids.length, 3);
  assert.deepStrictEqual([...s.coVu.tu].sort(), ['C', 'D', 'Mẫu'].sort());
  assert.strictEqual(s.coVu.cau, '📝 Làm đề nhanh đi');
  assert.strictEqual(s.coVu.tu[0], 'D', 'người cổ vũ mới nhất đứng đầu');
  assert.ok(!JSON.stringify(s.coVu).includes('Lê Văn'), 'chỉ tên gọi, không họ tên');
  ok(w.call('coVuDaXem', { ids: s.coVu.ids }, c.tok)); // người khác bấm × hộ → không đổi
  assert.strictEqual(w.me(b).coVu.ids.length, 3);
  ok(w.call('coVuDaXem', { ids: 'abc' }, b.tok)); // dữ liệu lạ → không lỗi, không đổi
  ok(w.call('coVuDaXem', { ids: s.coVu.ids }, b.tok));
  assert.strictEqual(w.me(b).coVu, null);
  w.next(); w.reAll(b, c);
  ok(w.call('nhomCoVu', { den: b.id, loai: 'HOCCUNG' }, c.tok));
  const s2 = w.me(b);
  assert.deepStrictEqual(s2.coVu.tu, ['C']);
});

t('C4 hết lượt ở nhóm cũ, đổi sang nhóm mới cùng ngày → máy chủ vẫn chặn lượt thứ 4', () => {
  const w = world();
  const { ban } = nhom(w, 3);
  ban.forEach((b, i) => ok(w.call('nhomCoVu', { den: b.id, loai: ['COLEN', 'GIULUA', 'LAMDE'][i] })));
  ok(w.call('nhomRoi'));
  const x = w.hs('Nhóm Mới Chủ');
  const g2 = ok(w.call('nhomTao', { ten: 'Proton' }, x.tok));
  w.re(w.A);
  ok(w.call('nhomVao', { ma: g2.ma }));
  assert.match(err(w.call('nhomCoVu', { den: x.id, loai: 'COLEN' })), /đủ 3 lượt/);
});

t('C5 CHO_NHOM tắt: không cổ vũ được, trang chủ không có ô cổ vũ', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  w.set({ CHO_NHOM: 'KHONG' }); w.reAll(ban[0]);
  assert.match(err(w.call('nhomCoVu', { den: 'HS0001', loai: 'COLEN' }, ban[0].tok)), /tắt/);
  const s = w.me(ban[0]);
  assert.ok(!s.coVu && !s.nhom && !s.nhomThuong);
});

/* ================= D. Mã mời ================= */
t('D1 mã mời: 6 ký tự trong bảng chữ an toàn, không trùng (11 nhóm thầy xếp + 1 em lập)', () => {
  const w = world();
  for (let i = 0; i < 40; i++) w.hs('Lớp Đông Em ' + i, '12X9');
  const x = ok(w.admin('adminNhomXep', { lop: '12X9' }));
  ok(w.call('nhomTao', { ten: 'Photon' }));
  const mas = w.table('Nhom').map((r) => String(r['Mã mời']));
  assert.strictEqual(mas.length, x.taoMoi + 1);
  assert.strictEqual(new Set(mas).size, mas.length);
  mas.forEach((m) => assert.match(m, /^[A-HJKMNP-Z2-9]{6}$/, m));
});

t('D2 nhập mã có khoảng trắng, gạch, chữ thường → vẫn nhận', () => {
  const w = world();
  const { ma } = nhom(w, 0);
  const b = w.hs('Bạn Gõ Mã');
  const go = ' ' + ma.slice(0, 3).toLowerCase() + '-' + ma.slice(3) + ' ';
  const v = ok(w.call('nhomVao', { ma: go }, b.tok));
  assert.strictEqual(v.n, 2);
});

t('D3 khác lớp → lỗi; đủ 4 → lỗi; đã ở nhóm → lỗi', () => {
  const w = world();
  const { ma, ban } = nhom(w, 3);
  const khac = w.hs('Bạn Lớp Khác', '12A2');
  assert.match(err(w.call('nhomVao', { ma }, khac.tok)), /lớp khác/);
  assert.match(err(w.call('nhomVao', { ma }, w.hs('Bạn Thứ Năm').tok)), /đủ 4/);
  w.re(ban[0]);
  assert.match(err(w.call('nhomVao', { ma }, ban[0].tok)), /đang ở một nhóm/);
});

t('D4 sai mã: 9 lần sai rồi đúng → vào được; 10 lần sai → khóa cả mã đúng; sau 1 giờ mở lại', () => {
  const w = world();
  const { ma } = nhom(w, 0);
  const b = w.hs('Bạn Gõ Sai');
  for (let i = 0; i < 9; i++) assert.match(err(w.call('nhomVao', { ma: 'QQQQQ' + (i + 2) }, b.tok)), /Không có nhóm/);
  ok(w.call('nhomVao', { ma }, b.tok));
  const c = w.hs('Bạn Gõ Sai Nhiều');
  for (let i = 0; i < 10; i++) err(w.call('nhomVao', { ma: 'QQQQQ' + (i % 8 + 2) }, c.tok));
  assert.match(err(w.call('nhomVao', { ma }, c.tok)), /sai mã nhiều lần/);
  // gas-shim tính hạn đệm theo giờ thật (không theo đồng hồ tua) → cho khóa đệm sai mã hết hạn như sau 1 giờ
  const k = 'nhsai_' + c.id; assert.ok(w.g._cache[k], 'có bộ đếm sai mã trong ScriptCache'); w.g._cache[k].exp = Date.now() - 1;
  w.re(c);
  const v = ok(w.call('nhomVao', { ma }, c.tok));
  assert.strictEqual(v.n, 3);
});

t('D5 đổi mã (em hoặc thầy): mã cũ hết dùng, mã mới dùng được', () => {
  const w = world();
  const { gid, ma } = nhom(w, 0);
  const ma2 = ok(w.call('nhomDoiMa')).ma;
  assert.notStrictEqual(ma2, ma);
  const b = w.hs('Bạn Mã Cũ');
  assert.match(err(w.call('nhomVao', { ma }, b.tok)), /Không có nhóm/);
  const ma3 = ok(w.admin('adminNhomDoiMa', { id: gid })).ma;
  assert.match(err(w.call('nhomVao', { ma: ma2 }, b.tok)), /Không có nhóm/);
  ok(w.call('nhomVao', { ma: ma3 }, b.tok));
  const c = w.hs('Bạn Ngoài');
  assert.match(err(w.call('nhomDoiMa', {}, c.tok)), /chưa ở nhóm/);
});

/* ================= E. Rời / đổi nhóm ================= */
t('E1 rời → lập nhóm mới → rời lần 2 cùng tuần: lỗi; Chủ nhật 23:59 vẫn lỗi; thứ Hai 00:01 được', () => {
  const w = world();
  w.toDow(3);
  nhom(w, 1);
  ok(w.call('nhomRoi'));
  ok(w.call('nhomTao', { ten: 'Lỗ đen' }));
  assert.match(err(w.call('nhomRoi')), /đã đổi nhóm một lần/);
  assert.strictEqual(w.v().roiDuoc, false);
  w.toDow(0); w.toVN(0, 23, 59); w.re(w.A);
  assert.match(err(w.call('nhomRoi')), /đã đổi nhóm/);
  w.g._tua(2 * 60e3); clearCache(w.g);
  assert.strictEqual(w.v().roiDuoc, true);
  ok(w.call('nhomRoi'));
});

t('E2 thầy chuyển em không tính vào giới hạn: em vẫn tự rời được trong tuần', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  const x = w.hs('Bạn Nhóm Khác');
  ok(w.admin('adminNhomLuu', { ten: 'Proton', lop: '12A1', ids: [x.id, ban[0].id] }));
  w.re(ban[0]);
  assert.strictEqual(w.v(ban[0]).ten, 'Proton');
  assert.strictEqual(w.v(ban[0]).roiDuoc, true);
  ok(w.call('nhomRoi', {}, ban[0].tok));
});

t('E3 bạn cuối cùng rời → nhóm tự xóa; tên nhóm dùng lại được trong lớp', () => {
  const w = world();
  const { gid, ban } = nhom(w, 1);
  ok(w.call('nhomRoi', {}, ban[0].tok));
  ok(w.call('nhomRoi'));
  assert.ok(!w.nhomRow(gid), 'đã xóa');
  const x = w.hs('Bạn Lập Lại');
  ok(w.call('nhomTao', { ten: 'Photon' }, x.tok));
  assert.match(err(w.call('nhomRoi', {}, w.hs('Chưa Nhóm').tok)), /chưa ở nhóm/);
});

/* ================= F. Giáo viên ================= */
t('F1 học sinh gọi 5 lệnh của thầy → lỗi quyền; không có phiên → lỗi', () => {
  const w = world();
  const { gid } = nhom(w, 1);
  const lenh = { adminNhomList: { lop: '12A1' }, adminNhomLuu: { ten: 'Proton', lop: '12A1', ids: ['HS0001'] }, adminNhomXoa: { id: gid }, adminNhomXep: { lop: '12A1' }, adminNhomDoiMa: { id: gid } };
  Object.keys(lenh).forEach((a) => {
    assert.match(err(w.call(a, lenh[a])), /quyền giáo viên/, a);
    assert.ok(!w.g.call(a, lenh[a]).ok, a + ' không phiên');
  });
  assert.ok(w.nhomRow(gid), 'nhóm còn nguyên');
  assert.strictEqual(w.table('Nhom').length, 1);
});

t('F2 nhomChia_: n = 2…40 → mọi nhóm 2–4 bạn, tổng đúng n, không có nhóm 1 bạn', () => {
  const w = world();
  for (let n = 2; n <= 40; n++) {
    const c = J(w.g.nhomChia_(n));
    assert.strictEqual(c.reduce((a, b) => a + b, 0), n, 'tổng ' + n);
    assert.ok(c.every((x) => x >= 2 && x <= 4), n + ': ' + c);
    if (n >= 3) assert.ok(c.every((x) => x >= 3) || n === 5 || n === 2, 'ưu tiên 3–4: ' + n + ' → ' + c);
  }
});

t('F3 xếp tự động: bỏ qua em đã có nhóm và em bị khóa; tên không trùng nhóm có sẵn trong lớp', () => {
  const w = world();
  nhom(w, 1, 'Lực hấp dẫn'); // HS0001 + 1 bạn ở 12A1
  const ids = []; for (let i = 0; i < 6; i++) ids.push(w.hs('Lớp Xếp Em ' + i).id);
  w.khoa(ids[5]);
  const x = ok(w.admin('adminNhomXep', { lop: '12A1' }));
  assert.strictEqual(x.soEm, 5);
  const moi = x.nhom.filter((g) => g.ten !== 'Lực hấp dẫn');
  assert.deepStrictEqual(moi.map((g) => g.ban.length).sort(), [2, 3]);
  assert.ok(!moi.some((g) => g.ban.some((b) => b.id === ids[5] || b.id === 'HS0001')));
  assert.strictEqual(new Set(x.nhom.map((g) => g.ten)).size, x.nhom.length);
  assert.match(err(w.admin('adminNhomXep', { lop: '12A1' })), /ít nhất 2 em/);
  assert.match(err(w.admin('adminNhomXep', {})), /Chọn một lớp/);
});

t('F4 sửa nhóm: >4 em, mã HS lạ, tên ngoài danh sách → lỗi; mã trùng gộp; em lớp khác được (thầy không giới hạn lớp)', () => {
  const w = world();
  const ids = []; for (let i = 0; i < 5; i++) ids.push(w.hs('Em Sửa ' + i).id);
  const lop2 = w.hs('Em Lớp Hai', '12A2').id;
  assert.match(err(w.admin('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids })), /tối đa 4/);
  assert.match(err(w.admin('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: ['HS9999'] })), /Không tìm thấy học sinh/);
  assert.match(err(w.admin('adminNhomLuu', { ten: 'Nhóm Vui', lop: '12A1', ids: [ids[0]] })), /không có trong danh sách/);
  assert.match(err(w.admin('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: [] })), /ít nhất 1 em/);
  const l = ok(w.admin('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: [ids[0], ids[0], ids[1], lop2] }));
  const g = l.nhom.find((x) => x.ten === 'Photon');
  assert.deepStrictEqual(g.ban.map((b) => b.id).sort(), [ids[0], ids[1], lop2].sort());
  const s = JSON.stringify(ok(w.admin('adminNhomList', { lop: '12A1' })));
  assert.ok(!/"(pin|email|ngaySinh)"/.test(s), 'danh sách của thầy không có PIN/email/ngày sinh');
  assert.ok(!s.includes(w.g.pinOf_(w.g.findStudent_(ids[0]))) || w.g.pinOf_(w.g.findStudent_(ids[0])).length < 4);
  // xóa nhóm → các em về "chưa có nhóm", lập nhóm mới được
  ok(w.admin('adminNhomXoa', { id: g.id }));
  const b = { id: ids[0] }; w.re(b);
  assert.strictEqual(w.v(b).coNhom, false);
  ok(w.call('nhomTao', { ten: 'Photon' }, b.tok));
  assert.match(err(w.admin('adminNhomXoa', { id: 'G_KHONG_CO' })), /Không tìm thấy nhóm/);
});

/* ================= G. Công tắc ================= */
t('G1 CHO_NHOM tắt: 7 lệnh nhóm của học sinh báo tắt; bộ đếm tuần vẫn chạy; bật lại thì được thưởng', () => {
  const w = world();
  w.toDow(2);
  const { ma, ban } = nhom(w, 1);
  w.set({ CHO_NHOM: 'KHONG' }); w.reAll(ban[0]);
  const lenh = { nhomCuaEm: {}, nhomTao: { ten: 'Proton' }, nhomVao: { ma }, nhomRoi: {}, nhomDoiMa: {}, nhomMucTieu: { loai: 'BAI' }, nhomCoVu: { den: ban[0].id, loai: 'COLEN' } };
  Object.keys(lenh).forEach((a) => assert.match(err(w.call(a, lenh[a])), /Nhóm học đang tắt/, a));
  const eid = w.makeExam();
  w.reAll(ban[0]);
  const r = w.exam(eid);
  assert.ok(r.xp && !r.xp.nhom, 'kết quả không có dòng nhóm');
  w.setTn(ban[0].id, { ngay: 5 });
  assert.strictEqual(JSON.parse(w.tt()['Đếm tuần nhóm (JSON)']).ngay, 1, 'vẫn đếm khi tắt');
  const s = w.me(); assert.ok(!('nhom' in s) && !s.coVu && !s.nhomThuong);
  w.set({ CHO_NHOM: 'CO' }); w.re(w.A);
  assert.ok(w.me().nhomThuong, 'bật lại: 6/6 → nhận');
});

t('G2 Thành tích tắt (CHO_NHOM vẫn CO): lệnh nhóm báo tắt; xpMe chỉ {bat:false}', () => {
  const w = world();
  nhom(w, 1);
  w.set({ CHO_THANH_TICH: 'KHONG' }); w.re(w.A);
  assert.match(err(w.call('nhomCuaEm')), /tắt/);
  assert.deepStrictEqual(w.me(), { bat: false });
  assert.strictEqual(ok(w.g.call('publicConfig')).nhom, false);
});

t('G3 NHOM_TU_LAP tắt: không tạo/vào bằng mã; nhóm sẵn có vẫn cổ vũ, chọn mục tiêu, rời được; thầy vẫn xếp', () => {
  const w = world();
  w.toDow(2);
  const { ma, ban } = nhom(w, 1);
  w.set({ NHOM_TU_LAP: 'KHONG' }); w.reAll(ban[0]);
  const x = w.hs('Em Chờ Thầy');
  assert.match(err(w.call('nhomTao', { ten: 'Proton' }, x.tok)), /Thầy sẽ xếp/);
  assert.match(err(w.call('nhomVao', { ma }, x.tok)), /Thầy sẽ xếp/);
  assert.strictEqual(w.v(x).tuLap, false);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  ok(w.call('nhomMucTieu', { loai: 'SUA' }));
  ok(w.call('nhomRoi', {}, ban[0].tok));
  ok(w.admin('adminNhomLuu', { ten: 'Proton', lop: '12A1', ids: [x.id, ban[0].id] }));
});

/* ================= H. Riêng tư ================= */
t('H1 RIÊNG TƯ: mọi response của em A (nhomCuaEm, nhomVao, nhomMucTieu, nhomCoVu, nhomDoiMa, xpMe, submitExam) không chứa XP, điểm, chuỗi, câu sai, PIN, email, ngày sinh, họ tên của bạn', () => {
  const w = world();
  w.toDow(2);
  const b = w.hs('Trần Bí Mật Hoa');
  // dữ liệu riêng của B: email, XP lạ, chuỗi lạ, bài làm sai
  const hsSh = w.g._sheets.HocSinh._data(), hHead = hsSh[0];
  const rB = hsSh.find((r) => r[0] === b.id); rB[hHead.indexOf('Email Google')] = 'hoa.bimat@example.com';
  clearCache(w.g); w.re(b);
  const eid = w.makeExam();
  w.re(b);
  w.exam(eid, { dung: 3 }, b.tok); // B đúng 3/8
  w.setXp(b.id, { xp: 98765 });
  w.g.__MEMO();
  { const now = w.now(), row = w.g.xpRowOf_(b.id, true), s = w.g.xpState_(row, now); s.ch.so = 57; s.ch.max = 61; w.g.xpSave_(b.id, row, s, now); clearCache(w.g); }
  const pinB = w.g.pinOf_(w.g.findStudent_(b.id));
  const out = [];
  w.re(w.A);
  const v0 = ok(w.call('nhomTao', { ten: 'Photon' })); out.push(['nhomTao', v0]);
  w.re(b);
  out.push(['nhomVao(B)', ok(w.call('nhomVao', { ma: v0.ma }, b.tok))]);
  w.re(w.A);
  out.push(['nhomCuaEm', w.v()]);
  out.push(['nhomMucTieu', ok(w.call('nhomMucTieu', { loai: 'NGAY' }))]);
  out.push(['nhomCoVu', ok(w.call('nhomCoVu', { den: b.id, loai: 'COLEN' }))]);
  out.push(['nhomDoiMa', ok(w.call('nhomDoiMa'))]);
  out.push(['submitExam', w.exam(eid)]);
  out.push(['xpMe', w.me()]);
  const ban = ['98765', 'Bí Mật', 'Trần', 'bimat', 'example.com', '2008', 'Câu thử', 'pa-A', '"diem"', '"soCauDung"', '"chuoi"', '"kyLuc"', '"email"', '"pin"', '"ngaySinh"', '"hoTen"'];
  out.forEach(([ten, data]) => {
    let s = JSON.stringify(data);
    // submitExam/xpMe là dữ liệu của chính A (điểm, câu của A): chỉ quét phần nhóm
    if (ten === 'submitExam') s = JSON.stringify(data.xp && data.xp.nhom);
    if (ten === 'xpMe') s = JSON.stringify({ nhom: data.nhom, coVu: data.coVu, nhomThuong: data.nhomThuong });
    ban.forEach((k) => assert.ok(!s.includes(k), `${ten} lộ "${k}": ${s.slice(0, 300)}`));
    assert.ok(!new RegExp('"' + pinB + '"').test(s) && !s.includes(':' + pinB + ',') , `${ten} có PIN của B`);
  });
  const v = out[2][1];
  const vb = v.ban.find((x) => x.id === b.id);
  assert.deepStrictEqual(Object.keys(vb).sort(), ['cap', 'daCoVu', 'gop', 'homNay', 'id', 'nhanVat', 'ten', 'toi', 'trung']); // Pha 14
  assert.strictEqual(vb.ten, 'Hoa');
  assert.ok(Number.isInteger(vb.cap) && vb.cap >= 1 && vb.cap < 100, 'cấp là số cấp, không phải XP');
  // B nhìn A: cũng không thấy câu A làm sai
  w.re(b);
  const sb = JSON.stringify(w.v(b));
  assert.ok(!sb.includes('Câu thử') && !sb.includes('pa-'), 'B không thấy câu của A');
  const cv = w.me(b).coVu;
  assert.deepStrictEqual(Object.keys(cv).sort(), ['cau', 'ids', 'loai', 'tu']);
});

t('H2 Gần đây: tối đa 5 dòng, không có "đã học hôm nay", không có điểm/XP/tên đề', () => {
  const w = world();
  const { ban } = nhom(w, 3);
  const eid = w.makeExam();
  ban.forEach((b) => { w.re(b); w.exam(eid, { dung: 2 }, b.tok); });
  w.re(w.A);
  ban.forEach((b, i) => ok(w.call('nhomCoVu', { den: b.id, loai: 'COLEN' }, i ? undefined : undefined)));
  ban.forEach((b, i) => { w.re(b); ok(w.call('nhomCoVu', { den: 'HS0001', loai: 'GIULUA' }, b.tok)); void i; });
  ban.forEach((b) => w.setTn(b.id, { dSua: 2, sua: 2 }));
  w.re(w.A);
  const v = w.v();
  assert.ok(v.ganDay.length <= 5, 'tối đa 5: ' + v.ganDay.length);
  assert.strictEqual(v.ganDay.length, 5);
  const s = JSON.stringify(v.ganDay);
  assert.ok(!/đã học hôm nay/.test(s));
  assert.ok(!/XP|điểm|Đề kiểm thử|\d+\/\d+/.test(s), s);
  v.ganDay.forEach((r) => assert.deepStrictEqual(Object.keys(r).sort(), ['gio', 'ngay', 't']));
});

/* ================= I. Sheet cũ / hỏng ================= */
t('I1 ô "Mục tiêu tuần (JSON)" và "Đếm tuần nhóm (JSON)" hỏng → vẫn chạy, coi như mặc định / 0', () => {
  const w = world();
  w.toDow(2);
  const { gid, ban } = nhom(w, 1);
  const sh = w.g._sheets.Nhom._data(), hd = sh[0];
  sh.find((r) => r[0] === gid)[hd.indexOf('Mục tiêu tuần (JSON)')] = '{hỏng';
  const tt = w.g._sheets.ThanhTich._data(), th = tt[0];
  tt.find((r) => r[0] === ban[0].id)[th.indexOf('Đếm tuần nhóm (JSON)')] = '[1,2';
  w.g.afterWrite_('Nhom'); w.g.afterWrite_('ThanhTich'); clearCache(w.g); w.reAll(ban[0]);
  const v = w.v();
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.tienDo], ['NGAY', 6, 0]);
  assert.ok(w.me(ban[0]).nhom);
  ok(w.call('nhomMucTieu', { loai: 'BAI' }));
});

console.log(passed + ' đạt' + (noted ? ', ' + noted + ' ghi nhận (xem báo cáo)' : '') + (failed ? ', ' + failed + ' KHÔNG ĐẠT: ' + fails.join(' | ') : ''));
