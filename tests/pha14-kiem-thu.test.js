// Kiểm thử độc lập Pha 14 (vai KIỂM THỬ) — Huy hiệu, phần máy chủ.  node tests/pha14-kiem-thu.test.js
// Viết theo đặc tả docs/spec/pha-14-huy-hieu.md (Q1–Q8, TC-14.x); chỉ đọc code để tra tên lệnh / tên trường.
// Dữ liệu tự soạn ("Câu thử"), không có nội dung đề thật, không có PIN thật.
// Ca "GHI NHẬN" không làm hỏng bộ test: in ra để đưa vào báo cáo (docs/bao-cao/pha-14-kiem-thu.md).
const assert = require('assert');
const path = require('path');
const { createContext } = require('./gas-shim');

let passed = 0, noted = 0;
const notes = [];
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 12).join('\n    ')); process.exitCode = 1; }
}
/** Ghi nhận lệch đặc tả / điểm đáng bàn (không làm hỏng bộ test). */
function note(ma, msg) { noted++; notes.push(ma + ': ' + msg); console.log('    GHI NHẬN ' + ma + ' — ' + msg); }
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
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

const TN = (i, dap, o) => Object.assign({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap || 'A' }, o || {});
const DS = (i, o) => Object.assign({ loai: 'DS', phan: 2, noiDung: 'Câu đúng sai thử ' + i, A: 'ý a', B: 'ý b', C: 'ý c', D: 'ý d', dapAn: 'ĐSĐS' }, o || {});
const TL = (i, dap, o) => Object.assign({ loai: 'TL', phan: 3, noiDung: 'Câu trả lời ngắn thử ' + i, dapAn: dap || '12' }, o || {});
const dung = (q) => q.loai === 'DS' ? 'DSDS' : q.loai === 'TL' ? String(q.dapAn).split('|')[0] : q.dapAn;
const sai = (q) => q.loai === 'DS' ? 'SDSD' : q.loai === 'TL' ? '99999' : (q.dapAn === 'A' ? 'B' : 'A');

function world(opts = {}) {
  const g = createContext({ quiet: true, codePath: opts.codePath || process.env.CODE_PATH || undefined }); // CODE_PATH: thử một bản Code.gs khác
  patchClock(g);
  // Các ca tua đồng hồ tới vài giờ: bắt đầu từ 8 giờ sáng (giờ Việt Nam) để không vắt qua nửa đêm giữa chừng (câu đúng ở ngày khác tính là đã khắc phục).
  const vn = new Date(g.Date.now() + 7 * 3600e3), phutNay = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  g._tua(((8 * 60 - phutNay + 1440) % 1440) * 60000);
  g.setup();
  const w = { g };
  w.login = () => (w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token);
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: opts.nv ? 'CO' : 'KHONG' });
  w.hs = (hoTen, lop) => { w.login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; const tok = ok(g.call('loginPin', { studentId: id, pin: g.pinOf_(g.findStudent_(id)) })).token; return { id, tok }; };
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.de = {};
  w.qs8 = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => TN(i, 'ABCD'[i % 4]));
  w.makeExam = (o = {}) => {
    w.login();
    const qs = o.qs || w.qs8;
    const id = ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'Đề kiểm thử', trangThai: 'MO', thoiGian: o.thoiGian || 30, hienLoiGiai: 'NGAY' }, questions: qs })).id;
    w.de[id] = qs;
    return id;
  };
  /** Làm đề: dung = số câu đúng (theo thứ tự), n = số câu trả lời, phut = phút làm, mucTieu, roi = số lần rời trang. */
  w.exam = (eid, o = {}, tok) => {
    const qs = w.de[eid];
    const n = o.n == null ? qs.length : o.n, d = o.dung == null ? n : o.dung;
    const s = ok(w.call('startExam', { examId: eid, mucTieu: o.mucTieu == null ? '' : o.mucTieu }, tok));
    const ans = {};
    s.questions.forEach((q, i) => {
      if (i >= n) return;
      const goc = qs[q.stt - 1];
      ans[q.stt] = (o.dungStt ? o.dungStt.includes(q.stt) : i < d) ? dung(goc) : (o.ansOf ? o.ansOf(goc) : sai(goc));
    });
    g._tua((o.phut == null ? 12 : o.phut) * 60000);
    const req = { attemptToken: s.attemptToken, answers: ans };
    if (o.roi != null) req.roiTrang = { n: o.roi, s: o.roi * 5 };
    const r = ok(w.call('submitExam', req, tok));
    r._token = s.attemptToken; r._req = req;
    return r;
  };
  w.moi = (r) => ((r.xp && r.xp.huyHieu && r.xp.huyHieu.moi) || []).map((x) => x.id);
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = (sid) => w.table('ThanhTich').find((r) => r['Mã HS'] === (sid || 'HS0001')) || null;
  w.hh = (sid) => g.hhParse_((g.xpRowOf_(sid || 'HS0001', true) || {}).huyHieu);
  w.now = () => g.Date.now();
  w.today = () => g.dayOf_(w.now());
  w.next = (n = 1) => { for (let i = 0; i < n; i++) { const now = w.now(); const vn = new Date(now + 7 * 3600e3); const toMid = DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 9 * 60 * 60e3); } clearCache(g); };
  w.setHh = (sid, fn) => {
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    fn(s.hh, s); s.hhDoi = true;
    g.xpSave_(sid, row, s, now); clearCache(g); g.__MEMO();
  };
  /** Ghi thẳng ô huyHieu (như thầy sửa tay / dữ liệu hỏng). */
  w.setCell = (sid, v) => {
    const d = g._sheets.ThanhTich._data(), H = d[0], c = H.indexOf('Huy hiệu (JSON)'), id = H.indexOf('Mã HS');
    let r = d.find((x) => x[id] === sid);
    if (!r) { r = H.map(() => ''); r[id] = sid; d.push(r); }
    r[c] = v; clearCache(g); g.__MEMO();
  };
  w.hhRow = (ma) => { const d = g._sheets.HuyHieu._data(); return { H: d[0], r: d.find((x) => x[0] === ma) }; };
  w.suaHH = (ma, cot, v) => { const { H, r } = w.hhRow(ma); r[H.indexOf(cot)] = v; clearCache(g); g.__MEMO(); };
  return w;
}
/** Xét một "bài" dựng tay (không qua nộp bài). */
function xetBai(w, b, h0) {
  const g = w.g, s = g.xpState_(null, w.now());
  if (h0) s.hh = h0;
  s.hh.tl = w.today();
  const items = (b.items || []).map((i) => Object.assign({ l: 'TN', md: 'TH', c: true, ans: true, r: 1, a: '', ch: '', lop: '', bai: '' }, i));
  const r = g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, bai: Object.assign({ kind: 'thi', kieu: '', serious: true, hetLuot: false, diem: 5, goal: null, san: 5, dur: 1800, used: 900, roi: '', lanDau: null, t: w.now() }, b, { items }) });
  return { moi: r.moi, h: s.hh };
}
const cau = (n, o) => Array.from({ length: n }, () => Object.assign({}, o || {}));
const xetTT = (w, s, o) => { s.hh.tl = s.hh.tl || w.today(); return w.g.hhXet_({ id: 'HS0001' }, s, Object.assign({ now: w.now(), row: null }, o || {})).moi; };

console.log('Pha 14 — kiểm thử độc lập (máy chủ):');

/* ================= A. Điều kiện mở từng nhóm (ca biên) ================= */
t('A1 Làm đề: nghiêm túc = trả lời ≥ 1/2 câu VÀ dùng ≥ 1/3 giờ; de10 đúng ở bài thứ 10', () => {
  const w = world();
  const e = w.makeExam(); // 8 câu, 30 phút
  let r = w.exam(e, { n: 3 }); // 3/8 < 1/2
  assert.ok(!w.moi(r).includes('de1'));
  r = w.exam(e, { phut: 9 }); // 9 phút < 10 phút (1/3 của 30)
  assert.ok(!w.moi(r).includes('de1'), 'dùng < 1/3 giờ: chưa nghiêm túc');
  assert.strictEqual(w.hh().dem.bai || 0, 0);
  const e2 = w.makeExam();
  r = w.exam(e2, { n: 4, phut: 10 }); // đúng 1/2 câu, đúng 1/3 giờ
  assert.ok(w.moi(r).includes('de1'), 'đúng mốc 1/2 câu và 1/3 giờ là nghiêm túc: ' + w.moi(r));
  for (let i = 0; i < 8; i++) { const ei = w.makeExam(); r = w.exam(ei); assert.ok(!w.moi(r).includes('de10'), 'bài ' + (i + 2)); }
  const e10 = w.makeExam();
  r = w.exam(e10);
  assert.ok(w.moi(r).includes('de10') && w.moi(r).includes('thi10'));
  assert.strictEqual(w.hh().dem.bai, 10);
});

t('A2 Thi như thật: đề 39 phút không tính; đề 40 phút bỏ 1 câu không tính; đúng 80% giờ thì tính', () => {
  const w = world();
  const e39 = w.makeExam({ thoiGian: 39 });
  let r = w.exam(e39, { phut: 39 });
  assert.ok(!w.moi(r).includes('that1'));
  const e40 = w.makeExam({ thoiGian: 40 });
  r = w.exam(e40, { n: 7, phut: 38 });
  assert.ok(!w.moi(r).includes('that1'), 'bỏ trống 1 câu');
  const e40b = w.makeExam({ thoiGian: 40 });
  r = w.exam(e40b, { phut: 32, dung: 0 }); // đúng 80%, sai hết vẫn là "thi như thật"
  assert.ok(w.moi(r).includes('that1'), w.moi(r));
});

t('A3 Điểm: đề 19 câu không có mốc 7; đề 20 câu đúng 7,0 có d7; mt1 khi mục tiêu = đúng mức sàn; on7 đứt khi một bài < 7', () => {
  const w = world();
  const q19 = Array.from({ length: 19 }, (_, i) => TN(i + 1, 'A'));
  const e19 = w.makeExam({ qs: q19 });
  let r = w.exam(e19);
  assert.ok(!w.moi(r).includes('d7') && !w.moi(r).includes('d10'));
  const q20 = Array.from({ length: 20 }, (_, i) => TN(i + 1, 'B'));
  const e20 = w.makeExam({ qs: q20 });
  r = w.exam(e20, { dung: 14, mucTieu: 7 }); // 7,0 điểm; sàn hiện tại = điểm bài trước (10)? → xem san
  assert.ok(w.moi(r).includes('d7') && !w.moi(r).includes('d8'));
  // on7: 4 bài ≥ 7 rồi 1 bài 6,5 → đếm lại
  const w2 = world();
  const ea = w2.makeExam({ qs: q20 });
  for (let i = 0; i < 4; i++) w2.exam(w2.makeExam({ qs: q20 }), { dung: 15 });
  w2.exam(w2.makeExam({ qs: q20 }), { dung: 13 });
  assert.strictEqual(w2.hh().dem.on7L, 0);
  r = w2.exam(ea, { dung: 15 });
  assert.ok(!w2.moi(r).includes('on7'));
  // mt1: mục tiêu đúng bằng mức sàn → mở; thấp hơn sàn 0,25 → không
  let x = xetBai(w2, { goal: 5, san: 5, diem: 5 });
  assert.ok(x.moi.includes('mt1'));
  x = xetBai(w2, { goal: 4.75, san: 5, diem: 9 });
  assert.ok(!x.moi.includes('mt1'));
});

t('A4 Ba phần: p3het cần ≥ 4 câu Phần III; p2het cần ≥ 4 câu Phần II; Phần II đúng 3/4 ý không mở p2a', () => {
  const w = world();
  const e = w.makeExam({ qs: [TL(1, '5'), TL(2, '6'), TL(3, '7'), DS(1), DS(2), DS(3)] });
  let r = w.exam(e);
  assert.ok(!w.moi(r).includes('p3het') && !w.moi(r).includes('p2het'));
  assert.ok(w.moi(r).includes('p2a'));
  const w2 = world();
  const e2 = w2.makeExam({ qs: [DS(1), DS(2), TN(1, 'A')] });
  r = w2.exam(e2, { dung: 0, ansOf: (q) => q.loai === 'DS' ? 'DSDD' : 'B' }); // 3/4 ý
  assert.ok(!w2.moi(r).includes('p2a'), w2.moi(r));
});

t('A5 Sổ tay: ghi chú 3 từ khác nhau đếm, 2 từ không đếm; khắc phục đếm theo loại lỗi', () => {
  const w = world();
  const e = w.makeExam({ qs: Array.from({ length: 4 }, (_, i) => TN(i + 1, 'A')) });
  w.exam(e, { dung: 0 });
  const keys = ok(w.call('notebook')).items.map((x) => x.key);
  ok(w.call('notebookTag', { items: keys.map((k) => ({ key: k, ma: 'TINH_TOAN' })) }));
  ok(w.call('notebookNote', { key: keys[0], text: 'quên đổi quên đổi' })); // 2 từ khác nhau
  assert.strictEqual(w.hh().dem.gc || 0, 0);
  ok(w.call('notebookNote', { key: keys[1], text: 'quên đổi đơn vị' }));
  assert.strictEqual(w.hh().dem.gc, 1);
  assert.strictEqual(w.hh().dem.pl, 4);
});

t('A5b GHI NHẬN: khắc phục đếm theo loại lỗi HIỆN TẠI, không theo "loại lúc khắc phục" — đổi loại lỗi câu đã khắc phục thì mở thêm huy hiệu', () => {
  const w = world();
  const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today();
  const mk = (ma) => Array.from({ length: 10 }, (_, i) => ({ key: 'k' + i, mau: 'xanh', chuong: 'C1', loi: { ma } }));
  let m = xetTT(w, s, { nb: { items: mk('CONG_THUC') } });
  assert.ok(m.includes('kpct'));
  m = xetTT(w, s, { nb: { items: mk('DOC_DE') } }); // cùng 10 câu, học sinh đổi loại lỗi rồi mở thẻ Huy hiệu
  const lech = m.includes('kpdd');
  m = xetTT(w, s, { nb: { items: mk('TINH_TOAN') } });
  if (lech) note('N-KT2', 'cùng 10 câu đã khắc phục, đổi loại lỗi ở Sổ tay (notebookTag nhận cả câu đã xanh) rồi mở thẻ → mở thêm kpdd, kptt (' + m + '). Đặc tả §3: "Loại lỗi lấy theo loại của câu lúc khắc phục". Một em có 10 câu xanh mở được cả 5 huy hiệu Hiếm của nhóm khắc phục.');
  assert.strictEqual(s.hh.dem.kp, 10, 'tổng khắc phục không tăng khi đổi loại');
});

t('A6 Chương: Đồng ở câu đúng thứ 20 (Phần II 3/4 ý không tính là đúng); Bạc đúng mốc 70%; Vàng cần đủ 10 câu VD', () => {
  const w = world();
  const ch = 'Sóng';
  let x = xetBai(w, { items: cau(19, { ch }).concat([{ ch, l: 'DS', c: false, r: 0 }]) });
  assert.ok(!x.h.co['CH:Sóng:dong']);
  x = xetBai(w, { items: cau(1, { ch }) }, x.h);
  assert.ok(x.moi.includes('CH:Sóng:dong'));
  // 21 câu (20 đúng); thêm 8 đúng + 11 sai = 40 câu: 28/40 = 70% đúng mốc → Bạc
  x = xetBai(w, { items: cau(8, { ch }).concat(cau(11, { ch, c: false, r: 0 })) }, x.h);
  assert.strictEqual(x.h.ch[ch].n, 40);
  assert.ok(x.h.co['CH:Sóng:bac'], 'đúng 70% (tỉ lệ ' + w.g.hhTiLeCh_(x.h.ch[ch]) + ')');
  // Vàng: 60 câu 100% nhưng 9 câu VD → chưa; câu VD thứ 10 → mở
  const w2 = world();
  let y = xetBai(w2, { items: cau(51, { ch }).concat(cau(9, { ch, md: 'VD' })) });
  assert.ok(!y.h.co['CH:Sóng:vang']);
  y = xetBai(w2, { items: cau(1, { ch, md: 'VDC' }) }, y.h);
  assert.ok(y.moi.includes('CH:Sóng:vang'));
  // bài chưa nghiêm túc / lượt 3 của đề không đếm vào chương
  const w3 = world();
  let z = xetBai(w3, { serious: false, items: cau(25, { ch }) });
  assert.ok(!z.h.ch[ch] && !z.h.co['CH:Sóng:dong']);
  z = xetBai(w3, { hetLuot: true, items: cau(25, { ch }) });
  assert.ok(!z.h.ch[ch]);
});

t('A6b GHI NHẬN: tỉ lệ chương làm tròn — 69,5% được tính là 70% (mở Bạc)', () => {
  const w = world();
  const ch = 'Động lượng';
  const x = xetBai(w, { items: cau(27, { ch }).concat([{ ch, l: 'DS', c: false, r: 0.8 }], cau(12, { ch, c: false, r: 0 })) });
  const tl = w.g.hhTiLeCh_(x.h.ch[ch]);
  assert.strictEqual(x.h.ch[ch].n, 40);
  if (x.h.co['CH:' + ch + ':bac']) note('G-KT1', 'tỉ lệ thật 27,8/40 = 69,5% → làm tròn ' + tl + '% → mở Bạc (cần "từ 70%"). Lệch nhỏ, chỉ ở mốc.');
});

t('A7 Chuỗi: c3/c7 theo kỷ lục chuỗi; thang20 = 20 ngày học trong tháng; cuoituan 4 tuần liền', () => {
  const w = world();
  const s = w.g.xpState_(null, w.now());
  s.ch.max = 6;
  let m = xetTT(w, s);
  assert.ok(m.includes('c3') && !m.includes('c7'));
  s.ch.max = 7;
  m = xetTT(w, s);
  assert.ok(m.includes('c7'));
  // tháng 12/2026: 20 ngày học (ngày 1…20), hôm nay = 15/12/2026 thật nên dùng ngày tháng hiện tại
  const today = w.today(), thang = today.slice(0, 7);
  const lich = {};
  for (let d = 1; d <= 19; d++) lich[thang + '-' + String(d).padStart(2, '0')] = 'h';
  s.ch.lich = lich;
  m = xetTT(w, s);
  assert.ok(!m.includes('thang20'));
  lich[thang + '-20'] = 'h';
  m = xetTT(w, s);
  assert.ok(m.includes('thang20'));
  // cuối tuần: 4 tuần liền thứ Bảy + Chủ nhật (tính từ tuần đã qua)
  const w2 = world(), s2 = w2.g.xpState_(null, w2.now());
  const wk = w2.g.xpWeek_(w2.now()), l2 = {};
  for (let i = 1; i <= 3; i++) { const mon = w2.g.nvAddDays_(wk, -7 * i); l2[w2.g.nvAddDays_(mon, 5)] = 'h'; l2[w2.g.nvAddDays_(mon, 6)] = 'h'; }
  s2.ch.lich = l2;
  m = xetTT(w2, s2);
  assert.ok(!m.includes('cuoituan'), '3 tuần');
  const mon4 = w2.g.nvAddDays_(wk, -28); l2[w2.g.nvAddDays_(mon4, 5)] = 'h'; l2[w2.g.nvAddDays_(mon4, 6)] = 'h';
  m = xetTT(w2, s2);
  assert.ok(m.includes('cuoituan'), '4 tuần: ' + s2.hh.dem.cuoiL);
});

t('A8 Nhiệm vụ: nv1 khi xong nhiệm vụ đầu; nv7 ở ngày tròn việc thứ 7 (không cần liền)', () => {
  const w = world();
  const s = w.g.xpState_(null, w.now());
  let m = xetTT(w, s, { nvRes: { moiXong: ['DE_THI'], duMoi: false } });
  assert.ok(m.includes('nv1') && !m.includes('nvngay'));
  for (let i = 0; i < 6; i++) { m = xetTT(w, s, { nvRes: { moiXong: ['A'], duMoi: true } }); assert.ok(!m.includes('nv7')); }
  m = xetTT(w, s, { nvRes: { moiXong: ['A'], duMoi: true } });
  assert.ok(m.includes('nv7'));
  assert.strictEqual(s.hh.dem.nv, 8);
});

t('A9 Nhóm: nh1 khi vào nhóm; nhmt chỉ khi có tuần nhận thưởng; nhl7 khi lửa nhóm đạt 7 ngày lúc em đang ở nhóm', () => {
  const w = world();
  ok(w.call('huyHieuCuaEm')); // qua lần tính lại
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  assert.ok(w.hh().co.nh1);
  assert.ok(!w.hh().co.nhmt);
  w.exam(w.makeExam()); // mốc: lửa nhóm 0
  // lửa nhóm lên 7 ngày (ghi thẳng như sau 7 ngày giữ lửa), rồi em nộp bài
  const d = w.g._sheets.Nhom._data(), H = d[0];
  const r = d.find((x) => x[H.indexOf('Mã nhóm')] === v.id);
  r[H.indexOf('Lửa nhóm')] = 7; r[H.indexOf('Kỷ lục lửa nhóm')] = 7; clearCache(w.g); w.g.__MEMO();
  const rr = w.exam(w.makeExam());
  assert.ok(w.moi(rr).includes('nhl7'), w.moi(rr));
  assert.ok(!w.moi(rr).includes('nhl30'));
});

t('A10 Bạn đồng hành: cap3 đúng ở XP lên cấp 3, chưa ở 1 XP dưới mốc', () => {
  const w = world();
  const s = w.g.xpState_(null, w.now());
  s.xp = w.g.XP_CAP[2] - 1;
  assert.ok(!xetTT(w, s).includes('cap3'));
  s.xp = w.g.XP_CAP[2];
  assert.ok(xetTT(w, s).includes('cap3'));
});

t('A11 Ẩn: ghost cần vắng ≥ 7 ngày (6 ngày không); pi theo giờ VN (23:59 ngày 13/3 không, 00:01 ngày 14/3 có)', () => {
  const w = world();
  const e = w.makeExam();
  w.exam(e);
  w.next(7); // học lại sau 6 ngày vắng
  let r = w.exam(w.makeExam());
  assert.ok(!w.moi(r).includes('ghost'), 'vắng 6 ngày');
  w.next(8);
  r = w.exam(w.makeExam());
  assert.ok(w.moi(r).includes('ghost'), 'vắng 7 ngày');
  const vn = (s) => Date.parse(s + '+07:00');
  let x = xetBai(w, { t: vn('2027-03-13T23:59:00'), items: cau(4) });
  assert.ok(!x.moi.includes('pi'));
  x = xetBai(w, { t: vn('2027-03-14T00:01:00'), items: cau(4) });
  assert.ok(x.moi.includes('pi'));
  x = xetBai(w, { t: vn('2026-12-31T23:59:00'), items: cau(4) });
  assert.ok(!x.moi.includes('khaibut'));
});

t('A12 Ẩn: newton chỉ câu Phần III đúng (9,8 ở Phần I không tính); phut89 chỉ khi còn < 2 phút; chamchac/tiachop đúng mốc', () => {
  const w = world();
  let x = xetBai(w, { items: [{ l: 'TN', a: '9,8' }, { l: 'TL', a: '9,8', c: false, r: 0 }] });
  assert.ok(!x.moi.includes('newton'));
  x = xetBai(w, { items: [{ l: 'TL', a: '9.81' }] });
  assert.ok(x.moi.includes('newton'), 'dấu chấm cũng nhận');
  x = xetBai(w, { goal: 5, san: 5, diem: 6, dur: 1800, used: 1680, items: cau(4) }); // còn đúng 2 phút
  assert.ok(!x.moi.includes('phut89'));
  x = xetBai(w, { kind: 'luyen', kieu: 'NHANH', dur: 600, used: 300, items: cau(10) }); // đúng một nửa thời gian
  assert.ok(!x.moi.includes('tiachop'));
  x = xetBai(w, { dur: 1000, used: 899, items: cau(10) });
  assert.ok(!x.moi.includes('chamchac'));
});

t('A13 Ẩn: donggio 5 ngày liền cùng khung 30 phút (lệch 31 phút thì không); tamhanh 8 bài trong một tuần', () => {
  const w = world();
  const vn = (s) => Date.parse(s + '+07:00');
  let h = null, x;
  ['2027-04-05T19:00', '2027-04-06T19:20', '2027-04-07T19:05', '2027-04-08T19:30'].forEach((d) => { x = xetBai(w, { t: vn(d + ':00'), items: cau(3) }, h); h = x.h; });
  x = xetBai(w, { t: vn('2027-04-09T19:31:00'), items: cau(3) }, h); // 19:00 → 19:31 lệch 31 phút
  const coLuc31 = x.moi.includes('donggio');
  const w2 = world(); h = null;
  ['2027-04-05T19:00', '2027-04-06T19:20', '2027-04-07T19:05', '2027-04-08T19:30', '2027-04-09T19:10'].forEach((d) => { x = xetBai(w2, { t: vn(d + ':00'), items: cau(3) }, h); h = x.h; });
  assert.ok(h.co.donggio, '5 ngày trong khung 19:00–19:30');
  if (coLuc31) note('G-KT2', 'donggio mở cả khi khung giờ trải 31 phút (19:00 → 19:31)');
  // tamhanh
  const w3 = world(); h = null;
  for (let i = 1; i <= 7; i++) { x = xetBai(w3, { items: [{ bai: 'Bài ' + i }] }, h); h = x.h; }
  assert.ok(!h.co.tamhanh);
  x = xetBai(w3, { items: [{ bai: 'Bài 8' }] }, h);
  assert.ok(x.moi.includes('tamhanh'));
});

t('A14 hotme: 3 huy hiệu trong một bài → mở; huy hiệu từ Sổ tay / nhóm (không phải bài) không tính; sankho đếm 10 ẩn', () => {
  const w = world();
  const s = w.g.xpState_(null, w.now());
  const m = xetTT(w, s, { nvRes: { moiXong: ['A'], duMoi: true }, chRes: { moi: true, dungThe: 1 } }); // nv1, nvngay, the1: không phải bài
  assert.ok(m.length >= 3 && !m.includes('hotme'), m);
});

/* ================= B. Bài không nghiêm túc / lượt đề > 2 ================= */
t('B1 Bài chưa nghiêm túc (trả lời < 1/2 câu): không mở huy hiệu nào của bài', () => {
  const w = world();
  // 21 câu: trả lời 10 câu đầu (đúng hết) → chưa nghiêm túc
  const qs = Array.from({ length: 19 }, (_, i) => TN(i + 1, 'A', { mucDo: i < 2 ? 'VDC' : 'TH' })).concat([TL(1, '9,8'), DS(1)]);
  const e = w.makeExam({ qs });
  const s0 = ok(w.call('startExam', { examId: e, mucTieu: '' }));
  const ans = {};
  s0.questions.forEach((q) => { const goc = qs[q.stt - 1]; if (goc.mucDo === 'VDC' || goc.loai !== 'TN' || q.stt <= 8) ans[q.stt] = dung(goc); });
  w.g._tua(12 * 60000);
  const r = ok(w.call('submitExam', { attemptToken: s0.attemptToken, answers: ans }));
  const got = w.moi(r);
  assert.ok(!got.includes('de1'));
  const la = got.filter((k) => ['newton', 'p2a', 'vdc1', 'lien10', 'lodang', 'hotme'].includes(k));
  if (la.length) note('N-KT1a', 'bài chưa nghiêm túc (trả lời ' + Object.keys(ans).length + '/' + qs.length + ' câu) vẫn mở: ' + la.join(', ') + '; bộ đếm p3/vd/vdc vẫn cộng (p3=' + (w.hh().dem.p3 || 0) + ', vdc=' + (w.hh().dem.vdc || 0) + ').');
});

t('B2 Lượt 3 trở đi của cùng một đề thi: không đếm câu; GHI NHẬN các huy hiệu vẫn mở được bằng làm lại đề cũ', () => {
  const w = world();
  const q20 = Array.from({ length: 20 }, (_, i) => TN(i + 1, 'C'));
  const e = w.makeExam({ qs: q20 });
  w.exam(e, { dung: 10 }); w.exam(e, { dung: 12 });
  const p3Truoc = w.hh().dem.vd || 0;
  const got = [];
  for (let i = 0; i < 10; i++) got.push(...w.moi(w.exam(e)));
  const h = w.hh();
  assert.strictEqual(h.dem.vd || 0, p3Truoc, 'lượt 3+ không đếm câu');
  const cay = ['de10', 'thi10', 'd7', 'd8', 'd9', 'd10', 'vuot', 'on7', 'bac3', 'lien10'].filter((k) => got.includes(k));
  if (cay.length) note('N-KT1b', 'làm lại MỘT đề thi 20 câu (đề cho xem đáp án ngay) 12 lần: lượt 3→12 vẫn mở ' + cay.join(', ') + '. XP của lượt 3+ đã bị chặn (HET_LUOT_DE), nhưng huy hiệu thì không. Đặc tả: "không có huy hiệu nào khuyến khích làm lại đề cũ để cày".');
});

/* ================= C. Tính lại một lần (Q1/Q2) ================= */
t('C1 Tính lại khi lần đầu là NỘP BÀI: bài vừa nộp không đếm hai lần; khung "có sẵn" vẫn hiện một lần khi mở thẻ; không cộng XP', () => {
  const w = world();
  const e = w.makeExam();
  for (let i = 0; i < 3; i++) w.exam(w.makeExam());
  w.setHh('HS0001', (h) => { Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, w.g.hhParse_(null)); });
  const xp0 = +w.tt()['Tổng XP'];
  const nk0 = w.table('NhatKyXP').length;
  const r = w.exam(e); // lần nộp đầu sau khi bật → tính lại 3 bài cũ + bài này
  assert.strictEqual(w.hh().dem.bai, 4, 'không đếm trùng bài vừa nộp');
  assert.ok(!w.moi(r).includes('de1'), 'de1 thuộc phần "có sẵn", không báo ở trang kết quả');
  const xpBai = (r.xp.cong || []).reduce((a, c) => a + c.xp, 0);
  assert.strictEqual(+w.tt()['Tổng XP'], xp0 + xpBai, 'chỉ XP của bài, không có XP huy hiệu');
  assert.ok(w.table('NhatKyXP').slice(nk0).every((x) => x['Loại'] !== 'HUY_HIEU'));
  assert.ok(ok(w.call('xpMe')).hhMoi >= 1, 'chấm đỏ cho khung có sẵn');
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(v.coSan && v.coSan.some((x) => x.id === 'de1'), 'khung có sẵn hiện khi mở thẻ');
  assert.ok(!v.moi.includes('de1'));
  assert.strictEqual(ok(w.call('huyHieuCuaEm')).coSan, undefined);
  // thầy: huy hiệu tính lại không vào "mới tuần này"
  w.login();
  const gl = ok(w.g.call('adminHuyHieuLop', { token: w.tTok, lop: '12A1' }));
  assert.ok(!gl.moiTuan.some((x) => x.id === 'de1'), 'de1 có sẵn không vào danh sách khen tuần này');
});

t('C2 Tính lại cho cùng lịch sử ra cùng bộ đếm như khi đếm trực tiếp (kể cả bài chưa nghiêm túc, lượt 3, đề luyện)', () => {
  const w = world();
  const q20 = Array.from({ length: 20 }, (_, i) => TN(i + 1, 'D', { chuong: 'Chương III. Từ trường', mucDo: i < 4 ? 'VD' : 'TH' }));
  const e = w.makeExam({ qs: q20, thoiGian: 40 });
  w.exam(e, { dung: 15, mucTieu: 7, phut: 33 });
  w.exam(e, { n: 5 }); // chưa nghiêm túc
  w.exam(e, { dung: 18, phut: 35 });
  w.exam(e, { dung: 20 }); // lượt 4
  w.next();
  const e2 = w.makeExam({ qs: [TL(1, '9,8'), TL(2, '3'), DS(1), TN(1, 'A')] });
  w.exam(e2, { roi: 0 }); w.exam(e2, { roi: 2 });
  const live = w.hh();
  w.setHh('HS0001', (h) => { Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, w.g.hhParse_(null)); });
  ok(w.call('huyHieuCuaEm'));
  const lai = w.hh();
  const keys = ['bai', 'thi', 'that', 'yenL', 'mt', 'mtL', 'p3', 'vd', 'vdc', 'on7L', 'tang', 'mx', 'cuoi'];
  const khac = keys.filter((k) => (live.dem[k] || 0) !== (lai.dem[k] || 0)).map((k) => k + ': trực tiếp ' + (live.dem[k] || 0) + ' / tính lại ' + (lai.dem[k] || 0));
  assert.deepStrictEqual(khac, []);
  const chiLive = Object.keys(live.co).filter((k) => !lai.co[k]), chiLai = Object.keys(lai.co).filter((k) => !live.co[k]);
  assert.deepStrictEqual(chiLai, []);
  assert.deepStrictEqual(chiLive.filter((k) => k !== 'hotme'), [], 'chỉ "Hốt cả mẻ" là không dựng lại được');
  assert.deepStrictEqual(live.ch['Từ trường'], lai.ch['Từ trường']);
});

t('C3 Tính lại với chiTiet hỏng / bài của đề đã xóa: không lỗi', () => {
  const w = world();
  const e = w.makeExam();
  w.exam(e); w.exam(e);
  const kq = w.g._sheets.KetQua._data(), H = kq[0];
  kq[1][H.indexOf('Chi tiết')] = '{hỏng';
  w.login(); ok(w.g.call('adminDeleteExam', { token: w.tTok, examId: e }));
  w.setHh('HS0001', (h) => { Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, w.g.hhParse_(null)); });
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(v.bat);
});

t('C4 Tính lại khi em đã làm 40 đề khác nhau: số lần đọc trang tính không tăng theo số đề', () => {
  const w = world();
  for (let i = 0; i < 40; i++) w.exam(w.makeExam());
  w.setHh('HS0001', (h) => { Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, w.g.hhParse_(null)); });
  clearCache(w.g); w.g.__MEMO(); w.g._resetStats();
  const t0 = Date.now();
  const v = ok(w.call('huyHieuCuaEm'));
  const ms = Date.now() - t0, rd = w.g._stats.reads;
  const n = Object.values(rd).reduce((a, b) => a + b, 0);
  console.log('      40 đề: đọc ' + n + ' lần ' + JSON.stringify(rd) + ', ' + ms + ' ms');
  assert.ok(v.coSan.some((x) => x.id === 'de10'));
  assert.ok(n <= 20, 'đọc ' + n + ' lần');
});

/* ================= D. Trưng tối đa 3 (Q4) ================= */
t('D1 Trưng: trùng id gộp; quá 3 bị chặn; id không phải mảng → bỏ trưng; huy hiệu thầy tắt tự biến mất khỏi nhóm', () => {
  const w = world();
  w.setHh('HS0001', (h) => { ['de1', 'nh1', 'c3', 'CH:Sóng:dong', 'newton'].forEach((k) => { h.co[k] = w.today(); }); h.tl = w.today(); });
  let r = ok(w.call('huyHieuTrung', { ids: ['de1', 'de1', 'de1', 'nh1'] }));
  assert.deepStrictEqual(r.trung.map((x) => x.id), ['de1', 'nh1']);
  assert.match(err(w.call('huyHieuTrung', { ids: ['de1', 'nh1', 'c3', 'newton'] })), /tối đa 3/);
  r = ok(w.call('huyHieuTrung', { ids: ['CH:Sóng:dong', 'newton', 'c3'] }));
  assert.deepStrictEqual(r.trung.map((x) => x.id), ['CH:Sóng:dong', 'newton', 'c3']);
  w.suaHH('c3', 'Bật', 'KHONG');
  assert.deepStrictEqual(ok(w.call('huyHieuCuaEm')).trung.map((x) => x.id), ['CH:Sóng:dong', 'newton']);
  assert.match(err(w.call('huyHieuTrung', { ids: ['c3'] })), /chưa có/);
  r = ok(w.call('huyHieuTrung', { ids: 'de1' }));
  assert.deepStrictEqual(r.trung, []);
});

t('D2 Nhóm: bạn thấy đúng huy hiệu trưng, không thấy bộ đếm; công tắc tắt thì không có trường trung', () => {
  const w = world();
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  const b = w.hs('Bạn Thử Hai');
  ok(w.call('nhomVao', { ma: v.ma }, b.tok));
  w.setHh(b.id, (h) => { h.co.d9 = w.today(); h.co.de1 = w.today(); h.tl = w.today(); });
  ok(w.call('huyHieuTrung', { ids: ['d9'] }, b.tok));
  let n = ok(w.call('nhomCuaEm'));
  const ban = n.ban.find((x) => x.id === b.id);
  assert.deepStrictEqual(ban.trung.map((x) => x.id), ['d9']);
  assert.ok(!JSON.stringify(n).includes('"de1"'), 'không lộ huy hiệu không trưng');
  w.set({ CHO_HUY_HIEU: 'KHONG' });
  n = ok(w.call('nhomCuaEm'));
  assert.ok(n.ban.every((x) => x.trung === undefined));
});

/* ================= E. % bạn cùng lớp (Q8) ================= */
t('E1 % bạn cùng lớp: chỉ số phần trăm, chỉ tính lớp mình, không có tên / mã bạn', () => {
  const w = world();
  const ban = Array.from({ length: 9 }, (_, i) => w.hs('Bạn Lớp Số ' + (i + 1)));
  const c = w.hs('Bạn Khác Lớp', '12A2');
  [ban[0], c].forEach((x) => w.setHh(x.id, (h) => { h.co.d8 = w.today(); h.tl = w.today(); }));
  clearCache(w.g);
  const v = ok(w.call('huyHieuCuaEm'));
  const d8 = v.ds.find((d) => d.id === 'd8');
  assert.strictEqual(d8.tiLe, 10, '1/10 em lớp 12A1: ' + d8.tiLe);
  const s = JSON.stringify(v);
  ['Bạn Lớp', 'Bạn Khác'].concat(ban.map((x) => x.id), [c.id]).forEach((k) => assert.ok(!s.includes(k), 'lộ ' + k));
  assert.ok(Object.keys(d8).every((k) => ['id', 'bo', 'icon', 'ten', 'moTa', 'hang', 'ngay', 'moi', 'tiLe', 'tienDo'].includes(k)), Object.keys(d8).join(','));
  // lớp nhỏ (3 em ở 12A3)
  const w2 = world();
  const a = w2.hs('Em Lớp Nhỏ Một', '12A3'), b = w2.hs('Em Lớp Nhỏ Hai', '12A3'), e = w2.hs('Em Lớp Nhỏ Ba', '12A3');
  w2.setHh(a.id, (h) => { h.co.d9 = w2.today(); h.tl = w2.today(); });
  clearCache(w2.g);
  const v2 = ok(w2.call('huyHieuCuaEm', {}, e.tok));
  const t9 = v2.ds.find((d) => d.id === 'd9').tiLe;
  assert.ok(b);
  if (t9 != null) note('G-KT3', 'lớp 3 em: "' + t9 + '% bạn cùng lớp đã có Chín phẩy" — em chưa có thì đoán được một bạn đạt 9 điểm. Đúng Q8 (chỉ phần trăm) nhưng lớp nhỏ lộ người (soát G-7).');
});

/* ================= F. Trang HuyHieu (Q6) ================= */
t('F1 Thầy sửa trang HuyHieu: "KHÔNG" có dấu cũng tắt; tắt CH_bac thì không mở Bạc và ẩn hạng Bạc; sửa tên huy hiệu ẩn vẫn không lộ khi chưa mở', () => {
  const w = world();
  w.suaHH('d7', 'Bật', 'KHÔNG');
  w.suaHH('CH_bac', 'Bật', 'khong');
  w.suaHH('newton', 'Tên', 'Táo rơi trúng đầu');
  w.suaHH('newton', 'Cách mở', 'Đáp số 9,8 ở Phần III');
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(!v.ds.some((d) => d.id === 'd7'));
  assert.ok(!v.chHang.some((c) => c.hang === 'bac'));
  const s = JSON.stringify(v);
  assert.ok(!s.includes('Táo rơi') && !s.includes('Đáp số 9,8'), 'tên/mô tả mới của huy hiệu ẩn không lộ');
  const x = xetBai(w, { items: cau(40, { ch: 'Sóng' }) });
  assert.ok(x.h.co['CH:Sóng:dong'] && !x.h.co['CH:Sóng:bac']);
  assert.strictEqual(v.toiDa, 95 + Object.keys(w.g.hhChuongDs_()).length * 2);
});

t('F2 GHI NHẬN: thầy sửa tên mẫu Chương mà quên {chuong} → máy dùng lại tên mặc định, không báo', () => {
  const w = world();
  w.suaHH('CH_dong', 'Tên', 'Làm quen chương');
  const info = w.g.hhInfo_('CH:Sóng:dong');
  if (info.ten === 'Làm quen Sóng') note('G-KT4', 'tên mẫu "Làm quen chương" (thiếu {chuong}) bị bỏ qua, hiện "Làm quen Sóng"; kiemTraSauTrienKhai không nhắc. Nên báo trong kiemTraSauTrienKhai.');
  else assert.ok(info.ten);
});

t('F3 Huy hiệu ẩn thầy đã tắt vẫn tính vào "Thợ săn kho báu"? (ghi nhận)', () => {
  const w = world();
  w.suaHH('newton', 'Bật', 'KHONG');
  const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today();
  ['ghost', 'dungday', 'gaclua', 'phoenix', 'newton', 'pi', 'khaibut', 'xongdat', 'lodang', 'lien10'].forEach((k) => { s.hh.co[k] = w.today(); });
  const m = xetTT(w, s);
  if (m.includes('sankho')) note('G-KT5', 'em có 10 huy hiệu ẩn, trong đó 1 huy hiệu thầy đã tắt (em không thấy nữa) → vẫn mở "Thợ săn kho báu"; em chỉ thấy 9 huy hiệu ẩn. Rất nhỏ.');
});

/* ================= G. Công tắc ================= */
t('G1 CHO_HUY_HIEU tắt: em không thấy (kết quả, trang chủ, thẻ, trưng, nhóm); thầy vẫn xem được; bật lại thì chấm đỏ đếm huy hiệu mở lúc tắt', () => {
  const w = world();
  w.set({ CHO_HUY_HIEU: 'KHONG' });
  const e = w.makeExam();
  const r = w.exam(e);
  assert.ok(r.xp && r.xp.huyHieu === undefined);
  assert.ok(!JSON.stringify(r).includes('Bước chân'), 'không lộ tên huy hiệu trong kết quả');
  assert.strictEqual(ok(w.call('xpMe')).hhMoi, undefined);
  assert.deepStrictEqual(ok(w.call('huyHieuCuaEm')), { bat: false });
  const pc = ok(w.g.call('publicConfig'));
  assert.ok(pc.features.includes('huyHieu'));
  assert.ok(w.hh().co.de1 && w.hh().tl, 'vẫn ghi âm thầm (cả tính lại)');
  w.login();
  const ge = ok(w.g.call('adminHuyHieuEm', { token: w.tTok, studentId: 'HS0001' }));
  assert.ok(ge.ds.find((d) => d.id === 'de1').ngay);
  w.set({ CHO_HUY_HIEU: 'CO' });
  assert.strictEqual(ok(w.call('xpMe')).hhMoi, 1);
});

/* ================= H. HH_NGAY_TET ================= */
t('H1 HH_NGAY_TET: nhận "6/2/2027", từ chối 31/02/2027; đổi ngày thì Xông đất theo ngày mới; để trống thì quay về mặc định', () => {
  const w = world();
  w.set({ HH_NGAY_TET: '6/2/2027' });
  assert.strictEqual(w.g.hhNgayTet_(), '2027-02-06');
  assert.match(err(w.g.call('adminSaveSettings', { token: w.tTok, settings: { HH_NGAY_TET: '31/02/2027' } })), /Ngày Tết/);
  w.set({ HH_NGAY_TET: '26/01/2028' });
  const vn = (s) => Date.parse(s + '+07:00');
  let x = xetBai(w, { t: vn('2027-02-06T09:00:00'), items: cau(3) });
  assert.ok(!x.moi.includes('xongdat'), 'ngày Tết cũ không còn tính');
  x = xetBai(w, { t: vn('2028-01-26T00:05:00'), items: cau(3) });
  assert.ok(x.moi.includes('xongdat'));
  const kq = w.g.call('adminSaveSettings', { token: w.tTok, settings: { HH_NGAY_TET: '' } });
  if (kq.ok) { w.g.__MEMO(); clearCache(w.g); note('G-KT6', 'để trống ô Ngày Tết được nhận, máy quay về ' + w.g.hhNgayTet_() + ' (mọi năm sau vẫn là 06/02/2027, không nhắc thầy).'); }
});

/* ================= I. Số lần đọc / ghi khi nộp bài ================= */
function demNop(codePath, nhom) {
  const w = world({ codePath });
  if (nhom) { const v = ok(w.call('nhomTao', { ten: 'Photon' })); const b = w.hs('Bạn Đo'); ok(w.call('nhomVao', { ma: v.ma }, b.tok)); }
  const e = w.makeExam();
  w.exam(e); w.next(); w.exam(w.makeExam()); // đã qua lần tính lại
  const e3 = w.makeExam();
  w.g.__MEMO();
  w.g._resetStats();
  w.exam(e3);
  const st = w.g._stats;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  return { reads: Object.assign({}, st.reads), writes: Object.assign({}, st.writes), nR: sum(st.reads), nW: sum(st.writes), cache: st.cacheCalls };
}
t('I1 Nộp bài: số lần GHI Sheet bằng Pha 13 (1.14.3); số lần ĐỌC không tăng (có / không có nhóm)', () => {
  const cu = path.join('/tmp/claude-0/s/067107933325/scratchpad', 'Code-1.14.gs');
  const fs = require('fs');
  if (!fs.existsSync(cu)) { note('—', 'không có bản Code 1.14.3 để so (bỏ qua)'); return; }
  [false, true].forEach((nhom) => {
    const a = demNop(cu, nhom), b = demNop(undefined, nhom);
    if (process.env.CODE_PATH) console.log('      (bản đang thử: ' + process.env.CODE_PATH + ')');
    console.log('      ' + (nhom ? 'có nhóm' : 'không nhóm') + ': 1.14.3 đọc ' + a.nR + ' ghi ' + a.nW + ' cache ' + a.cache + ' | bản thử đọc ' + b.nR + ' ghi ' + b.nW + ' cache ' + b.cache);
    assert.deepStrictEqual(b.writes, a.writes, 'ghi: ' + JSON.stringify(a.writes) + ' → ' + JSON.stringify(b.writes));
    const them = Object.keys(b.reads).filter((k) => (b.reads[k] || 0) > (a.reads[k] || 0));
    if (them.length) note('G-KT7', (nhom ? 'có nhóm' : 'không nhóm') + ': nộp bài đọc thêm ' + them.map((k) => k + ' ' + (a.reads[k] || 0) + '→' + b.reads[k]).join(', '));
  });
});

/* ================= J. Dữ liệu hỏng trong cột huyHieu ================= */
t('J1 Ô huyHieu hỏng / sai kiểu: nộp bài, trang chủ, thẻ Huy hiệu, nhóm, thầy đều không lỗi', () => {
  const bad = ['{', '[]', 'null', '"chuỗi"', '123', '{"co":[],"moi":"de1","trung":{"a":1},"dem":[],"ch":"x"}',
    '{"co":{"de1":"hôm qua","c3":12345},"dem":{"bai":"abc","yenL":null}}',
    '{"ch":{"Sóng":null,"Dao động":5,"Khí":{"g":"x","n":"y"}}}',
    '{"x":{"gio":[1,2],"tb":5,"nw":"x"},"tlDs":"de1","tl":"abc"}',
    // đã tính lại (tl có) → không được dựng lại từ đầu
    '{"tl":"2026-12-01","ch":{"Sóng":null}}',
    '{"tl":"2026-12-01","ch":{"Sóng":{"g":null,"n":"x","d":{}}}}',
    '{"tl":"2026-12-01","dem":{"bai":"abc","yenL":{}},"x":{"gio":{"2026-12-14":"x"},"tb":{"w":"x","ds":"y"},"nw":{}}}',
    '{"tl":"2026-12-01","co":{"de1":"2026-12-01"},"trung":["de1",null,{}],"moi":[null,5]}'];
  const loi = [];
  bad.forEach((v) => {
    const w = world();
    const v2 = ok(w.call('nhomTao', { ten: 'Photon' }));
    w.setCell('HS0001', v);
    const buoc = [];
    try { ok(w.call('xpMe')); } catch (e) { buoc.push('xpMe: ' + e.message); }
    try { ok(w.call('nhomCuaEm')); } catch (e) { buoc.push('nhomCuaEm: ' + e.message); }
    try { ok(w.call('huyHieuCuaEm')); } catch (e) { buoc.push('huyHieuCuaEm: ' + e.message); }
    w.setCell('HS0001', v);
    let r = null;
    try { r = w.exam(w.makeExam()); } catch (e) { buoc.push('submitExam: ' + e.message); }
    if (r && !(r.xp && r.xp.cong && r.xp.cong.length)) buoc.push('submitExam: mất XP');
    w.setCell('HS0001', v);
    try { r = w.exam(w.makeExam()); if (!w.hh().co.de1) buoc.push('sau khi nộp vẫn không có de1 (huy hiệu đứng im)'); } catch (e) { buoc.push('submit 2: ' + e.message); }
    try { w.login(); ok(w.g.call('adminHuyHieuLop', { token: w.tTok, lop: '12A1' })); ok(w.g.call('adminHuyHieuEm', { token: w.tTok, studentId: 'HS0001' })); } catch (e) { buoc.push('admin: ' + e.message); }
    assert.ok(v2);
    if (buoc.length) loi.push(v + ' → ' + buoc.join('; '));
  });
  if (loi.length) note('N-KT3', 'ô huyHieu hỏng làm lỗi: ' + loi.join(' || '));
});

t('J2 Ô huyHieu rất lớn (nhiều chương từ cột Chủ đề): dưới 50 000 ký tự sau nhiều bài', () => {
  const w = world();
  let h = null, x;
  for (let k = 0; k < 4; k++) { x = xetBai(w, { items: Array.from({ length: 30 }, (_, i) => ({ ch: 'Chủ đề tự đặt số ' + (k * 30 + i) + ' — tên dài cho đủ sáu mươi ký tự ở đây nhé' })) }, h); h = x.h; }
  for (let k = 0; k < 60; k++) { x = xetBai(w, { items: Array.from({ length: 120 }, (_, i) => ({ ch: 'Chủ đề tự đặt số ' + i + ' — tên dài cho đủ sáu mươi ký tự ở đây nhé' })) }, h); h = x.h; }
  const len = JSON.stringify(h).length;
  console.log('      120 chương × 60 câu: ' + len + ' ký tự');
  if (len > 50000) note('G-KT8', 'em gặp 120 "chương" khác nhau (đề thầy nhập tay có cột Chủ đề riêng từng câu): ô huyHieu ' + len + ' ký tự > 50 000 (giới hạn một ô Google Sheets) → lần ghi sau sẽ lỗi. Nên giới hạn số chương lưu hoặc chỉ lấy cột Chương.');
});

/* ================= K. Riêng tư, quyền ================= */
t('K1 Học sinh gọi lệnh thầy bằng token học sinh: bị từ chối; huyHieuCuaEm không nhận studentId của bạn', () => {
  const w = world();
  const b = w.hs('Bạn Riêng Tư');
  w.setHh(b.id, (h) => { h.co.d10 = w.today(); h.tl = w.today(); });
  const v = ok(w.call('huyHieuCuaEm', { studentId: b.id }));
  assert.ok(!v.ds.find((d) => d.id === 'd10').ngay, 'không xem được của bạn');
  assert.ok(!w.call('adminHuyHieuEm', { studentId: b.id }).ok);
  assert.ok(!w.call('adminHuyHieuLop', { lop: '12A1' }).ok);
  assert.ok(!w.g.call('huyHieuCuaEm', {}).ok, 'chưa đăng nhập');
});

console.log(process.exitCode ? 'CÓ LỖI' : `pha14-kiem-thu.test: ${passed} ca đạt, ${noted} ghi nhận`);
if (notes.length) console.log('Ghi nhận:\n- ' + notes.join('\n- '));
