// Kiểm thử độc lập Pha 17 (vai KIỂM THỬ) — Thưởng điểm thi cao (Đỉnh, Bứt phá), phần máy chủ: ca biên người làm chưa thử.
//   node tests/pha17-kiem-thu.test.js        (CODE_PATH=<Code.gs> để chạy bản khác; ONLY=<chuỗi> để chạy một ca)
// Viết theo đặc tả docs/spec/pha-17-thuong-diem-cao.md (Q1–Q9, mục 1–8); chỉ đọc code để tra tên lệnh / tên trường.
// Dữ liệu tự soạn ("Câu thử", tên học sinh giả), không có nội dung đề thật, không có PIN thật.
// Ca "GHI NHẬN" không làm hỏng bộ test: in ra lệch đặc tả để đưa vào báo cáo (docs/bao-cao/pha-17-kiem-thu.md).
const assert = require('assert');
const { createContext } = require('./gas-shim');

let passed = 0, failed = 0, noted = 0;
const notes = [];
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 14).join('\n    ')); process.exitCode = 1; }
}
/** Ghi nhận lệch đặc tả / lỗi (không làm hỏng bộ test). */
function note(ma, msg) { noted++; notes.push(ma + ': ' + msg); console.log('    GHI NHẬN ' + ma + ' — ' + msg); }
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi: ' + JSON.stringify(r).slice(0, 200)); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3, HOUR = 3600e3, MIN = 60e3;
/** dd/MM/yyyy HH:mm theo giờ VN. */
const fmt = (ms) => { const d = new Date(ms + 7 * HOUR); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => { Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; }); g.__MEMO(); };
const NEN = ['binhMinh', 'daiDuong', 'rungThong', 'hoangHon', 'cucQuang', 'dungNham', 'thienHa', 'cauVong'];
let soTen = 0;
const tenGia = () => { const H = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đỗ', 'Bùi']; const T = ['An', 'Bình', 'Chi', 'Dũng', 'Hân', 'Hà', 'Khang', 'Lan', 'Minh', 'Ngọc', 'Phúc']; const k = soTen++; return H[k % H.length] + ' Văn ' + T[Math.floor(k / H.length) % T.length] + ' ' + k; };

function world() {
  const g = createContext({ quiet: true, codePath: process.env.CODE_PATH || undefined });
  patchClock(g);
  g.setup();
  const w = { g };
  const login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  login();
  w.set = (o) => { login(); const r = ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); clearCache(g); return r; };
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG' });
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.hs = (lop, hoTen) => { login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen: hoTen || tenGia(), lop: lop || '12A1', ngaySinh: '03/03/2008' } })).id; return w.relog({ id }); };
  w.a = w.relog({ id: 'HS0001' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, h) => g.call(a, Object.assign({ token: (h || w.a).tok }, b || {}));
  w.gv = (a, b) => { login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  const tn = (i) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i + ' về sóng dừng', A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: 'ABCD'[i % 4], loiGiai: 'Lời giải thử ' + i });
  w.qs = Array.from({ length: 40 }, (_, i) => tn(i + 1));
  /** o.loai (KIEM_TRA), o.n (20), o.ketThuc (ms), o.tg (phút, 30) */
  w.makeExam = (o = {}) => {
    login();
    return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'KT thử ' + (++w.k), trangThai: 'MO', thoiGian: o.tg || 30, hienLoiGiai: 'SAU_HAN', loaiDe: o.loai || 'KIEM_TRA', ketThuc: o.ketThuc ? fmt(o.ketThuc) : '', soLanLam: 5 }, questions: w.qs.slice(0, o.n || 20) })).id;
  };
  w.k = 0;
  /** Làm đề, sai `sai` câu đầu. o.tua (phút, 12), o.roi (số lần rời trang), o.trong (số câu bỏ trống cuối). */
  w.lam = (eid, h, sai = 0, o = {}) => {
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, h));
    const ans = {};
    const n = s.questions.length;
    s.questions.forEach((q) => { if (o.trong && q.stt > n - o.trong) return; const d = w.qs[q.stt - 1].dapAn; ans[q.stt] = q.stt <= sai ? (d === 'A' ? 'B' : 'A') : d; });
    g._tua((o.tua == null ? 12 : o.tua) * MIN);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans, roiTrang: o.roi != null ? { n: o.roi, s: 20 } : undefined }, h));
  };
  w.table = (name) => { const d = g._sheets[name] ? g._sheets[name]._data() : [[]]; return d.slice(1).map((r) => Object.fromEntries(d[0].map((hh, i) => [hh, r[i]]))); };
  w.td = () => w.table('ThuongDiem');
  w.dinh = (eid) => w.td().filter((r) => r['Mức'] === 'DINH' && (!eid || r['Mã đề'] === eid));
  w.bp = (sid) => w.td().filter((r) => r['Mức'] === 'BUT_PHA' && (!sid || r['Mã HS'] === sid));
  w.tt = (sid) => w.table('ThanhTich').find((x) => x['Mã HS'] === sid) || {};
  w.me = (h) => { clearCache(g); return ok(w.call('xpMe', {}, h)); };
  w.now = () => g.Date.now();
  w.tua = (ms) => { g._tua(ms); clearCache(g); };
  // 09:00 giờ VN hôm sau
  const vnNow = new Date(w.now() + 7 * HOUR);
  w.tua(DAY - ((vnNow.getUTCHours() * 60 + vnNow.getUTCMinutes()) * MIN + vnNow.getUTCSeconds() * 1e3 + vnNow.getUTCMilliseconds()) + 9 * HOUR);
  return w;
}
const th = (r) => (r.xp || {}).thuong;
const khoa = (w, h) => { const st = w.g.findStudent_(h.id); ok(w.gv('adminSaveStudent', { student: { id: h.id, hoTen: st.hoTen, lop: st.lop, ngaySinh: st.ngaySinh, trangThai: 'KHOA' } })); clearCache(w.g); };
const nhom = (w, ban) => { const v = ok(w.call('nhomTao', { ten: 'Photon' })); ban.forEach((b) => ok(w.call('nhomVao', { ma: v.ma }, b))); return v; };

console.log('Pha 17 — kiểm thử độc lập (máy chủ):');

/* ---------------- A. Bài nào được xét (Q1, Q2, Q9, mục 2) ---------------- */
t('K-A1 đề Kiểm tra 19 câu: không thưởng, không làm mốc, không Đỉnh; 20 câu là đủ (biên Q1)', () => {
  const w = world();
  const e19 = w.makeExam({ n: 19, ketThuc: w.now() + 60 * MIN });
  assert.strictEqual(th(w.lam(e19, w.a, 0)), undefined, '19 câu 10 điểm vẫn có thưởng');
  // 19 câu không phải mốc: đề 20 câu tiếp theo là đề Kiểm tra đầu tiên → "mốc", không Bứt phá
  const r = th(w.lam(w.makeExam(), w.a, 10)); // 5,0
  assert.strictEqual(r && r.moc, 5, 'đề 20 câu sau đề 19 câu phải là mốc: ' + JSON.stringify(r));
  w.tua(2 * HOUR);
  w.me();
  assert.strictEqual(w.dinh(e19).length, 0, 'đề 19 câu có Đỉnh');
});

t('K-A2 lượt 2: không thưởng dù lượt 1 bị loại (quá nhanh); lượt 2 10 điểm không thành Đỉnh, không nâng điểm tốt nhất cũ', () => {
  const w = world();
  w.lam(w.makeExam(), w.a, 8); // mốc 6,0
  const e = w.makeExam({ ketThuc: w.now() + 2 * HOUR });
  const r1 = th(w.lam(e, w.a, 0, { tua: 2 })); // quá nhanh
  assert.ok(r1 && r1.khong, 'lượt 1 quá nhanh phải bị loại: ' + JSON.stringify(r1));
  const r2 = th(w.lam(e, w.a, 0));
  assert.deepStrictEqual(r2, { luot2: true });
  assert.strictEqual(w.bp().length, 0);
  // lượt đầu của đề e là 10 điểm (dù không nghiêm túc) → mốc cũ = 10 → đề sau 7,0 không Bứt phá
  const r3 = th(w.lam(w.makeExam(), w.a, 6));
  assert.ok(!r3 || !r3.butPha, 'mốc phải tính cả lượt đầu không nghiêm túc');
  w.tua(3 * HOUR); w.me();
  assert.strictEqual(w.dinh(e).length, 0, 'lượt 2 thành Đỉnh');
});

t('K-A3 rời trang đúng 2 lần vẫn thưởng, đúng 3 lần thì không (Bứt phá và Đỉnh); bài bị loại vẫn là mốc điểm tốt nhất', () => {
  const w = world();
  const b = w.hs();
  w.lam(w.makeExam(), b, 10); // mốc 5,0
  const e = w.makeExam({ ketThuc: w.now() + 2 * HOUR });
  const r2 = th(w.lam(e, b, 0, { roi: 2 }));
  assert.ok(r2 && r2.butPha, 'rời 2 lần phải được Bứt phá: ' + JSON.stringify(r2));
  const c = w.hs();
  w.lam(w.makeExam(), c, 10); // mốc 5,0
  const r3 = th(w.lam(e, c, 0, { roi: 3 }));
  assert.deepStrictEqual(r3, { khong: 'ROI_TRANG' });
  // c: bài 10 điểm bị loại vẫn là mốc → đề sau 9,5 không Bứt phá
  const r4 = th(w.lam(w.makeExam(), c, 1));
  assert.ok(!r4 || !r4.butPha, 'bài rời trang 3 lần không được tính vào mốc');
  w.tua(3 * HOUR); w.me();
  const d = w.dinh(e).map((x) => x['Mã HS']);
  assert.ok(d.includes(b.id), 'rời 2 lần 10 điểm phải Đỉnh');
  assert.ok(!d.includes(c.id), 'rời 3 lần 10 điểm vẫn Đỉnh');
  const kx = ok(w.gv('adminThuongDe', { examId: e })).khongXet;
  assert.deepStrictEqual(kx.map((x) => [x.lyDo, x.roiTrang]), [['ROI_TRANG', 3]]);
});

t('K-A4 bài không nghiêm túc: bỏ trống quá nửa, làm dưới 1/3 thời gian → không thưởng; đúng 1/3 thời gian vẫn thưởng', () => {
  const w = world();
  w.lam(w.makeExam(), w.a, 20); // mốc 0
  assert.ok(th(w.lam(w.makeExam(), w.a, 0, { trong: 11 })).khong, 'bỏ trống 11/20 vẫn thưởng');
  const b = w.hs();
  w.lam(w.makeExam(), b, 20);
  assert.ok(th(w.lam(w.makeExam(), b, 0, { tua: 9.9 })).khong, '9,9/30 phút vẫn thưởng');
  const c = w.hs();
  w.lam(w.makeExam(), c, 20);
  const r = th(w.lam(w.makeExam(), c, 0, { tua: 10 }));
  assert.ok(r && r.butPha, 'đúng 10/30 phút phải được: ' + JSON.stringify(r));
});

t('K-A5 nộp sau lúc bảng mở (thầy bấm Đóng sớm, em nộp muộn): không Bứt phá, không Đỉnh', () => {
  const w = world();
  const b = w.hs();
  w.lam(w.makeExam(), b, 10); // mốc 5
  const e = w.makeExam(); // không có giờ đóng
  const s = ok(w.call('startExam', { examId: e, mucTieu: '' }, b));
  w.tua(MIN);
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions }));
  w.tua(33 * MIN); // Đóng + 33 phút > Đóng + 30 + 2
  const ans = {}; s.questions.forEach((q) => { ans[q.stt] = w.qs[q.stt - 1].dapAn; });
  const r = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, b));
  assert.deepStrictEqual(th(r), { khong: 'NOP_MUON' });
  w.me(b);
  assert.strictEqual(w.dinh(e).length, 0);
  assert.strictEqual(w.bp().length, 0);
});

t('K-A6 vào thi sát giờ đóng (thời gian làm bị rút còn 15 phút), làm 6 phút: XP tính nghiêm túc thì thưởng cũng phải xét (mục 2 "xpSerious_ trả \'\'")', () => {
  const w = world();
  w.lam(w.makeExam(), w.a, 10); // mốc 5
  const e = w.makeExam({ ketThuc: w.now() + 15 * MIN });
  const r = w.lam(e, w.a, 0, { tua: 6 });
  const xpNghiem = !r.xp.lyDo;
  const tv = th(r);
  if (xpNghiem && (!tv || tv.khong)) note('K-1', 'bài XP coi là nghiêm túc (6/15 phút) nhưng thưởng loại "' + (tv && tv.khong) + '" vì tdHopLe_ so với thoiGian đề (30 phút) chứ không với thời gian thật của lượt (a.dur)');
  else assert.ok(tv && tv.butPha);
});

/* ---------------- B. Bứt phá (Q7, Q8) ---------------- */
t('K-B1 đề 40 câu: 6,25 → 7,25 là Bứt phá (đúng +1); 7,25 → 8,0 (+0,75) không', () => {
  const w = world();
  w.lam(w.makeExam({ n: 40 }), w.a, 15); // 6,25
  const r1 = th(w.lam(w.makeExam({ n: 40 }), w.a, 11)); // 7,25
  assert.deepStrictEqual([r1.butPha.tu, r1.butPha.len], [6.25, 7.25]);
  const r2 = th(w.lam(w.makeExam({ n: 40 }), w.a, 8)); // 8,0
  assert.ok(!r2 || !r2.butPha, '+0,75 thành Bứt phá');
  assert.strictEqual(w.bp()[0]['Lý do / điểm cũ'] + '', '6.25');
  // đổi mốc BUT_PHA_DIEM = 0,5 → 8,0 → 8,5 có (đề 20 câu)
  w.set({ BUT_PHA_DIEM: '0,5' });
  assert.ok(th(w.lam(w.makeExam(), w.a, 3)).butPha, 'mốc 0,5 không áp dụng');
});

t('K-B2 điểm tốt nhất cũ chỉ lấy lượt đầu đề Kiểm tra ≥ 20 câu: Luyện tập, Thi đua, Kiểm tra 19 câu, lượt 2 đều không tính', () => {
  const w = world();
  w.lam(w.makeExam({ loai: 'LUYEN_TAP' }), w.a, 0);
  w.lam(w.makeExam({ loai: 'THI_DUA' }), w.a, 0);
  w.lam(w.makeExam({ n: 19 }), w.a, 0);
  const e = w.makeExam();
  assert.strictEqual(th(w.lam(e, w.a, 12)).moc, 4, 'Luyện tập / Thi đua / 19 câu bị tính làm mốc');
  w.lam(e, w.a, 0); // lượt 2: 10 điểm
  const r = th(w.lam(w.makeExam(), w.a, 10)); // 5,0 ≥ 4 + 1
  assert.ok(r && r.butPha && r.butPha.tu === 4, 'lượt 2 bị tính vào điểm tốt nhất: ' + JSON.stringify(r));
});

t('K-B3 túi thẻ: 1 → 2 → 3 → đầy (giữ 3, báo đầy); sang tuần mới phát thẻ không kéo 3 về 2 và không lên 4', () => {
  const w = world();
  const sid = w.a.id;
  w.lam(w.makeExam(), w.a, 12); // 4
  const kq = [10, 8, 6].map((sai) => th(w.lam(w.makeExam(), w.a, sai)).butPha);
  assert.deepStrictEqual(kq.map((x) => [x.the, x.day, x.theCon]), [[1, false, 2], [1, false, 3], [0, true, 3]]);
  assert.match(w.bp(sid)[2]['Ghi chú'], /đầy/);
  w.tua(7 * DAY);
  let me = w.me();
  assert.strictEqual(me.chuoi.theCon, 3, 'tuần mới: thẻ ' + me.chuoi.theCon);
  w.tua(7 * DAY);
  me = w.me();
  assert.ok(me.chuoi.theCon <= 3, 'lên quá 3: ' + me.chuoi.theCon);
  assert.strictEqual(+w.tt(sid)['Thẻ giữ lửa còn'] <= 3, true);
});

t('K-B4 mở đủ 8 nền theo thứ tự, Bứt phá lần 9 chỉ còn thẻ (không nền, vẫn ghi dòng BUT_PHA)', () => {
  const w = world();
  w.set({ BUT_PHA_DIEM: '0.25' });
  w.lam(w.makeExam({ n: 40 }), w.a, 36); // 1,0
  const nen = [];
  for (let i = 1; i <= 9; i++) nen.push(th(w.lam(w.makeExam({ n: 40 }), w.a, 36 - i)).butPha.nen);
  assert.deepStrictEqual(nen, NEN.concat(['']));
  assert.strictEqual(w.bp().length, 9);
  assert.deepStrictEqual(JSON.parse(w.tt(w.a.id)['Nền tên (JSON)']).mo, NEN);
  const me = w.me();
  assert.strictEqual(me.td.butPhaLan, 9);
  assert.deepStrictEqual(me.td.nenMo, NEN);
});

t('K-B5 chọn nền: chưa mở / tên bịa / chuỗi lạ bị chặn; nền đã mở chọn được; em lớp khác không chọn hộ được', () => {
  const w = world();
  w.lam(w.makeExam(), w.a, 10); w.lam(w.makeExam(), w.a, 8); // binhMinh
  ['daiDuong', 'cauVong', 'xanhLa', '<b>x</b>', '__proto__', 'constructor'].forEach((n) => {
    const r = w.call('nenTenChon', { nen: n });
    assert.ok(!r.ok, 'chọn được nền "' + n + '"');
  });
  assert.strictEqual(ok(w.call('nenTenChon', { nen: 'binhMinh' })).nen, 'binhMinh');
  const b = w.hs('12A2');
  assert.ok(!w.call('nenTenChon', { nen: 'binhMinh' }, b).ok, 'em chưa mở mà chọn được');
  assert.ok(!w.g.call('nenTenChon', { nen: 'binhMinh' }).ok, 'không đăng nhập mà gọi được');
  assert.strictEqual(w.me().td.nen, 'binhMinh');
});

t('K-B6 không cộng XP cho Bứt phá: hai em cùng bài, một em Bứt phá → XP cộng thêm của bài như nhau, nhật ký XP không có loại mới', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  w.lam(w.makeExam(), b, 10); // mốc 5
  w.lam(w.makeExam(), c, 10);
  w.lam(w.makeExam({ loai: 'THI_DUA' }), c, 0); // không ảnh hưởng mốc
  const e = w.makeExam(), e0 = w.makeExam();
  w.lam(e0, c, 4); // c: mốc 8 (lượt đầu đề Kiểm tra khác)
  const xb0 = +w.tt(b.id)['Tổng XP'], xc0 = +w.tt(c.id)['Tổng XP'];
  const rb = w.lam(e, b, 3), rc = w.lam(e, c, 3);
  assert.ok(th(rb).butPha && !th(rc).butPha);
  assert.strictEqual(+w.tt(b.id)['Tổng XP'] - xb0, +w.tt(c.id)['Tổng XP'] - xc0, 'XP cộng thêm khác nhau');
  const loai = new Set(w.table('NhatKyXP').map((x) => x['Loại']));
  assert.ok(![...loai].some((x) => /DINH|BUT|THUONG/.test(x)), 'nhật ký XP có loại thưởng: ' + [...loai]);
});

/* ---------------- C. Đỉnh (Q3, mục 4) ---------------- */
t('K-C1 mốc 8,5: đúng 8,5 có, 8,25 (đề 40 câu) không; lý do DIEM; hết hạn = lúc bảng mở + 7 ngày', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  const ket = w.now() + 60 * MIN;
  const e = w.makeExam({ n: 40, ketThuc: ket });
  w.lam(e, b, 6); w.lam(e, c, 7); // 8,5 · 8,25
  w.tua(ket + 31 * MIN - w.now()); // trước mốc mở (ket + 32)
  w.me(b);
  assert.strictEqual(w.td().length, 0, 'xét Đỉnh trước lúc bảng mở');
  w.tua(MIN); // đúng ket + 32
  w.me(b);
  const d = w.dinh(e);
  assert.deepStrictEqual(d.map((x) => [x['Mã HS'], x['Lý do / điểm cũ']]), [[b.id, 'DIEM']]);
  const het = w.g.timeOf_(d[0]['Hết vinh danh']);
  assert.ok(Math.abs(het - (ket + 32 * MIN + 7 * DAY)) < MIN, 'hết hạn lệch: ' + d[0]['Hết vinh danh']);
});

t('K-C2 top 3: lớp 9 bài không xét top, 10 bài có; bằng điểm xếp theo thời gian; bằng cả điểm và thời gian cùng hạng, cùng Đỉnh', () => {
  const w = world();
  const e = w.makeExam({ ketThuc: w.now() + 10 * HOUR });
  // 12B1: 10 bài. (điểm, phút): A 7,0/10 ; B 7,0/12 ; C 6,5/12 ; D 6,5/12 ; E 6,5/13 ; còn lại 5,0
  const lop = Array.from({ length: 10 }, () => w.hs('12B1'));
  const plan = [[6, 10], [6, 12], [7, 12], [7, 12], [7, 13], [10, 12], [10, 12], [10, 12], [10, 12], [10, 12]];
  lop.forEach((h, i) => w.lam(e, h, plan[i][0], { tua: plan[i][1] }));
  // 12B2: 9 bài, 6,0 cao nhất → không ai Đỉnh
  const lop2 = Array.from({ length: 9 }, () => w.hs('12B2'));
  lop2.forEach((h) => w.lam(e, h, 8));
  w.tua(11 * HOUR); w.me(lop[0]);
  const d = Object.fromEntries(w.dinh(e).map((x) => [x['Mã HS'], x]));
  assert.deepStrictEqual(lop.map((h) => d[h.id] ? +d[h.id]['Hạng lớp'] : 0), [1, 2, 3, 3, 0, 0, 0, 0, 0, 0]);
  assert.ok(lop2.every((h) => !d[h.id]), 'lớp 9 bài có Đỉnh top');
  assert.strictEqual(d[lop[0].id]['Lý do / điểm cũ'], 'TOP');
  assert.strictEqual(+d[lop[0].id]['Số bài của lớp'], 10);
});

t('K-C3 lớp 10 bài nhưng 1 bài rời trang 3 lần → chỉ 9 bài hợp lệ → không xét top; lượt 2 không đếm thêm bài', () => {
  const w = world();
  const e = w.makeExam({ ketThuc: w.now() + 10 * HOUR });
  const lop = Array.from({ length: 10 }, () => w.hs('12C1'));
  lop.forEach((h, i) => w.lam(e, h, 10 + i, i === 9 ? { roi: 3 } : {}));
  w.lam(e, lop[0], 0); // lượt 2
  w.tua(11 * HOUR); w.me(lop[0]);
  assert.strictEqual(w.dinh(e).length, 0, 'lớp chỉ 9 bài hợp lệ mà vẫn xét top');
});

t('K-C4 Đỉnh vì cả điểm và top: lý do DIEM+TOP; DINH_TOP = 0 thì chỉ xét điểm', () => {
  const w = world();
  const e = w.makeExam({ ketThuc: w.now() + 10 * HOUR });
  const lop = Array.from({ length: 10 }, () => w.hs('12D1'));
  lop.forEach((h, i) => w.lam(e, h, i === 0 ? 1 : 10));
  w.tua(11 * HOUR); w.me(lop[0]);
  const d = w.dinh(e);
  const a = d.find((x) => x['Mã HS'] === lop[0].id);
  assert.strictEqual(a['Lý do / điểm cũ'], 'DIEM+TOP');
  assert.strictEqual(d.length, 10, 'chín bạn bằng điểm, bằng giờ cùng hạng 2 → cùng Đỉnh (Q3)');
  // DINH_TOP = 0
  w.set({ DINH_TOP: '0' });
  const e2 = w.makeExam({ ketThuc: w.now() + 10 * HOUR });
  lop.forEach((h, i) => w.lam(e2, h, i === 0 ? 1 : 10));
  w.tua(11 * HOUR); w.me(lop[0]);
  assert.deepStrictEqual(w.dinh(e2).map((x) => x['Lý do / điểm cũ']), ['DIEM']);
});

t('K-C5 học sinh bị khóa: khóa trước lúc xét thì không Đỉnh; khóa sau thì bạn cùng lớp không thấy trong vinh danh', () => {
  const w = world();
  const b = w.hs(), c = w.hs(), d = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + HOUR });
  w.lam(e, b, 0); w.lam(e, c, 0);
  khoa(w, b);
  w.tua(2 * HOUR); w.me(d);
  assert.deepStrictEqual(w.dinh(e).map((x) => x['Mã HS']), [c.id]);
  khoa(w, c);
  const v = w.me(d).td;
  assert.strictEqual(v.de.length, 0, 'em bị khóa vẫn hiện ở vinh danh');
});

t('K-C6 lớp khác không thấy; em đổi lớp sau khi lên Đỉnh vẫn thấy mình', () => {
  const w = world();
  const b = w.hs('12E1'), c = w.hs('12E2');
  const e = w.makeExam({ ketThuc: w.now() + HOUR });
  w.lam(e, b, 0);
  w.tua(2 * HOUR);
  assert.strictEqual(w.me(c).td.de.length, 0, 'lớp khác thấy vinh danh');
  assert.strictEqual(w.me(b).td.de.length, 1);
  const st = w.g.findStudent_(b.id);
  ok(w.gv('adminSaveStudent', { student: { id: b.id, hoTen: st.hoTen, lop: '12E2', ngaySinh: st.ngaySinh } }));
  w.relog(b);
  const vb = w.me(b).td;
  assert.ok(vb.vang && vb.de.length === 1 && vb.de[0].ds[0].toi, 'đổi lớp rồi không thấy mình');
});

t('K-C7 đề đóng sớm bằng nút Đóng (không có giờ đóng): xét sau Đóng + thời gian + 2 phút; đề không giờ đóng chưa Đóng thì không bao giờ xét', () => {
  const w = world();
  const b = w.hs();
  const e = w.makeExam(); // không giờ đóng
  const e2 = w.makeExam();
  w.lam(e, b, 0); w.lam(e2, b, 0);
  w.tua(3 * DAY); w.me(b);
  assert.strictEqual(w.td().length, 0, 'đề chưa đóng mà đã xét');
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions }));
  w.tua(31 * MIN); w.me(b);
  assert.strictEqual(w.dinh(e).length, 0, 'xét trước Đóng + 32 phút');
  w.tua(2 * MIN); w.me(b);
  assert.strictEqual(w.dinh(e).length, 1);
  assert.strictEqual(w.dinh(e2).length, 0);
  // đề có giờ đóng xa nhưng thầy bấm Đóng sớm
  const e3 = w.makeExam({ ketThuc: w.now() + 5 * DAY });
  w.lam(e3, b, 0);
  const ex3 = ok(w.gv('adminGetExam', { examId: e3 }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex3.exam, { trangThai: 'DONG' }), questions: ex3.questions }));
  w.tua(33 * MIN); w.me(b);
  assert.strictEqual(w.dinh(e3).length, 1, 'Đóng sớm đề có giờ đóng xa không xét');
});

t('K-C8 đề có bảng mở trước mốc THUONG_TU (dán bản mới sau khi đề đóng): không xét; đề mở bảng sau mốc thì xét', () => {
  const w = world();
  const b = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  w.tua(HOUR); // bảng đã mở, chưa ai mở trang
  w.g._props.THUONG_TU = String(w.now()); // giáo viên dán 1.18.0 lúc này
  w.me(b);
  assert.strictEqual(w.td().length, 0, 'xét lại đề cũ');
  assert.strictEqual(ok(w.gv('adminThuongDe', { examId: e })).truocMoc, true);
  const e2 = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e2, b, 0);
  w.tua(HOUR); w.me(b);
  assert.strictEqual(w.dinh(e2).length, 1);
  // Bứt phá vẫn dùng đề cũ làm mốc: e (10đ) là mốc → không Bứt phá
  assert.strictEqual(w.bp().length, 0);
});

t('K-C9 đề có bảng mở quá 7 ngày mà chưa ai mở trang: không xét nữa (vinh danh đã hết hạn)', () => {
  const w = world();
  const b = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  w.tua(8 * DAY); w.me(b);
  assert.strictEqual(w.dinh(e).length, 0);
});

t('K-C10 nhiều lượt gọi "cùng lúc": hai lệnh đọc bảng đệm cũ (chưa có XET) vẫn chỉ một dòng XET, không trùng DINH', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0); w.lam(e, c, 0);
  w.tua(HOUR);
  const now = w.now();
  const ex = w.g.findExam_(e), mb = w.g.ktMoBang_(ex);
  w.g.tdXetDe_(ex, mb, now); // lệnh thứ nhất
  w.g.tdXetDe_(ex, mb, now); // lệnh thứ hai (đã có ở đầu hàng đợi, kiểm tra cũ chưa thấy XET)
  w.g.tdXetCho_(now);
  ok(w.call('xpMe', {}, b)); ok(w.call('xpMe', {}, c)); ok(w.gv('adminThuongDe', { examId: e })); ok(w.gv('adminOverview'));
  assert.strictEqual(w.td().filter((r) => r['Mức'] === 'XET').length, 1);
  assert.strictEqual(w.dinh(e).length, 2);
});

t('K-C11 thầy mở lại đề sau khi đã xét (gia hạn giờ đóng): bạn làm muộn 10 điểm — ghi lại có Đỉnh hay không; vinh danh cũ không vỡ', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  w.tua(HOUR); w.me(b);
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'MO', ketThuc: fmt(w.now() + HOUR) }), questions: ex.questions }));
  w.lam(e, c, 0);
  w.tua(2 * HOUR);
  const v = w.me(c).td;
  assert.ok(v.de.length >= 1);
  if (!w.dinh(e).some((x) => x['Mã HS'] === c.id)) note('K-MO-LAI', 'thầy gia hạn đề Kiểm tra sau khi đã xét Đỉnh: bạn nộp trong thời gian gia hạn 10 điểm không bao giờ được xét Đỉnh (dòng XET đã có) — đặc tả chưa nói; nên ghi cho thầy');
});

t('K-C12 thầy xóa đề sau khi đã có Đỉnh: trang chủ, Nhóm, thầy Tổng quan không vỡ', () => {
  const w = world();
  const b = w.hs();
  nhom(w, [b]);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, w.a, 0);
  w.tua(HOUR); w.me(b);
  ok(w.gv('adminDeleteExam', { examId: e }));
  clearCache(w.g);
  const v = w.me(b).td;
  assert.ok(Array.isArray(v.de));
  ok(w.call('nhomCuaEm', {}, b));
  ok(w.gv('adminOverview'));
});

/* ---------------- D. Vinh danh, khung vàng, nền tên (Q4–Q6) ---------------- */
t('K-D1 lên Đỉnh đề mới khi khung cũ còn 2 ngày: khung kéo dài thêm 7 ngày tính từ đề mới (Q5)', () => {
  const w = world();
  const b = w.hs();
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  w.tua(HOUR); w.me(b);
  w.tua(5 * DAY);
  const e2 = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e2, b, 1);
  w.tua(HOUR);
  const v = w.me(b).td;
  assert.strictEqual(v.dinhLan, 2);
  assert.strictEqual(v.de.length, 2, 'hai đề còn hạn cùng hiện');
  w.tua(3 * DAY); // đề cũ hết, đề mới còn
  const v2 = w.me(b).td;
  assert.strictEqual(v2.vang, true, 'mất khung dù Đỉnh đề mới còn hạn');
  assert.deepStrictEqual(v2.de.map((x) => x.examId), [e2]);
});

t('K-D2 khung vàng hết đúng hạn khi không có Đỉnh mới; nền tên thì giữ', () => {
  const w = world();
  const b = w.hs();
  w.lam(w.makeExam(), b, 10);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  ok(w.call('nenTenChon', { nen: 'binhMinh' }, b));
  w.tua(HOUR); w.me(b);
  const het = w.g.timeOf_(w.dinh(e)[0]['Hết vinh danh']);
  w.tua(het - w.now() - MIN);
  assert.strictEqual(w.me(b).td.vang, true);
  w.tua(2 * MIN);
  const v = w.me(b).td;
  assert.strictEqual(v.vang, false, 'quá hạn vẫn khung');
  assert.strictEqual(v.nen, 'binhMinh');
  assert.strictEqual(v.de.length, 0);
});

t('K-D3 ẩn tên trước lúc xét: vẫn Đỉnh, vẫn khung, bạn không thấy; thầy vẫn thấy; hộp chúc mừng (moi) chỉ có ở em', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  ok(w.call('vinhDanhAn', { an: true }, b));
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0); w.lam(e, c, 2);
  w.tua(HOUR);
  const vc = w.me(c).td;
  assert.deepStrictEqual(vc.de[0].ds.map((x) => x.toi), [true], 'bạn vẫn thấy em đã ẩn tên');
  assert.strictEqual(vc.moi.length, 1);
  const vb = w.me(b).td;
  assert.ok(vb.vang && vb.an && vb.moi.length === 1);
  assert.strictEqual(ok(w.gv('adminThuongDe', { examId: e })).dinh.length, 2);
  // em lớp khác không có moi của bạn
  assert.strictEqual(w.me(w.hs('12Z9')).td.moi.length, 0);
});

t('K-D4 khung vàng + nền ở Nhóm, XP tuần, bảng Thi đua, Hỏi đáp; bảng Kiểm tra không có nền (Q6); không lộ mã HS / PIN ở vinh danh', () => {
  const w = world();
  w.set({ CHO_HOI_DAP: 'CO' });
  const b = w.hs();
  nhom(w, [b]);
  w.lam(w.makeExam(), w.a, 10);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, w.a, 1); // 9,5: Bứt phá + Đỉnh
  ok(w.call('nenTenChon', { nen: 'binhMinh' }));
  w.lam(e, b, 4);
  const td = w.makeExam({ loai: 'THI_DUA' });
  w.lam(td, w.a, 2); w.lam(td, b, 4);
  w.tua(HOUR);
  const ban = ok(w.call('nhomCuaEm', {}, b)).ban.find((x) => !x.toi);
  assert.ok(ban.vang && ban.nen === 'binhMinh', 'Nhóm: ' + JSON.stringify(ban));
  clearCache(w.g);
  const xh = ok(w.call('xepHangXpTuan', {}, b)).rows.find((x) => !x.laToi);
  assert.ok(!xh.vang && xh.nen === 'binhMinh', 'XP tuần (thầy chốt 22/12: bảng biệt danh không hiện khung vàng của bạn khác)');
  assert.ok(ok(w.call('xepHangXpTuan', {})).rows.find((x) => x.laToi).vang, 'XP tuần: em vẫn thấy khung vàng của mình');
  const lb = ok(w.call('leaderboard', { examId: td }, b)).rows.find((x) => !x.laToi);
  assert.ok(!lb.vang && lb.nen === 'binhMinh', 'Thi đua (không khung vàng của bạn khác)');
  const kt = ok(w.call('leaderboard', { examId: e }, b));
  assert.ok((kt.rows || []).length && kt.rows.every((x) => !x.nen && !x.vang), 'bảng Kiểm tra có nền/khung: ' + JSON.stringify(kt.rows));
  // Hỏi đáp: em hỏi một câu sai, bạn xem
  const hd = w.call('hoiDapHoi', { key: e + '#1', noiDung: 'Câu 1 mình chưa hiểu chỗ này' });
  if (hd.ok) {
    const v = ok(w.call('hoiDapXem', { id: hd.data.id }, b));
    const tu = v.hoi && (v.hoi.tu || v.hoi.nguoi);
    assert.ok(tu && tu.vang && tu.nen === 'binhMinh', 'Hỏi đáp: ' + JSON.stringify(tu));
  } else note('K-HD', 'không hỏi được để kiểm khung ở Hỏi đáp: ' + hd.error);
  const s = JSON.stringify(w.me(b).td);
  assert.ok(!s.includes(w.a.id) && !s.includes(b.id), 'vinh danh lộ mã HS');
  assert.ok(!/pin|email|ngaySinh/i.test(s), 'vinh danh lộ PIN / email / ngày sinh');
});

t('K-D5 BXH_AN_TEN: bạn thấy tên viết tắt, em thấy tên mình đủ; hộp chúc mừng của em vẫn đủ', () => {
  const w = world();
  const b = w.hs('12F1', 'Nguyễn Thị Phương Thảo'), c = w.hs('12F1');
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0);
  w.set({ BXH_AN_TEN: 'CO' });
  w.tua(HOUR);
  const ten = w.me(c).td.de[0].ds[0].ten;
  assert.notStrictEqual(ten, 'Nguyễn Thị Phương Thảo');
  assert.ok(!/Phương Thảo/.test(ten) || ten.length < 22, 'viết tắt: ' + ten);
  assert.strictEqual(w.me(b).td.de[0].ds[0].ten, 'Nguyễn Thị Phương Thảo');
});

/* ---------------- E. Thầy (Q9, mục 7) ---------------- */
t('K-E1 thầy bỏ Đỉnh: bạn không thấy, mất khung ở Nhóm; trả lại thì có lại; id lạ / id dòng XET bị từ chối; học sinh không gọi được', () => {
  const w = world();
  const b = w.hs();
  nhom(w, [b]);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, w.a, 0);
  w.tua(HOUR);
  const d = ok(w.gv('adminThuongDe', { examId: e }));
  const id = d.dinh[0].id;
  ok(w.gv('adminThuongBo', { id }));
  clearCache(w.g);
  assert.strictEqual(w.me(b).td.de.length, 0);
  assert.ok(!ok(w.call('nhomCuaEm', {}, b)).ban.find((x) => !x.toi).vang, 'bỏ rồi vẫn khung');
  ok(w.gv('adminThuongBo', { id, bo: false }));
  clearCache(w.g);
  assert.ok(ok(w.call('nhomCuaEm', {}, b)).ban.find((x) => !x.toi).vang, 'trả lại không có khung');
  assert.ok(!w.gv('adminThuongBo', { id: 'TD_KHONG_CO' }).ok);
  const xet = w.td().find((r) => r['Mức'] === 'XET');
  assert.ok(!w.gv('adminThuongBo', { id: xet['Mã'] }).ok, 'bỏ được dòng XET');
  assert.ok(!w.call('adminThuongBo', { id }, b).ok);
  assert.ok(!w.call('adminThuongDe', { examId: e }, b).ok);
});

t('K-E2 thầy xem đề chưa tới giờ: chưa xét, moBang đúng; đề Luyện tập trả loaiDe, không lỗi; đề 19 câu không liệt kê "không xét"', () => {
  const w = world();
  const ket = w.now() + HOUR;
  const e = w.makeExam({ ketThuc: ket });
  w.lam(e, w.a, 0);
  const d = ok(w.gv('adminThuongDe', { examId: e }));
  assert.strictEqual(d.daXet, false);
  assert.ok(Math.abs(new Date(d.moBang).getTime() - (ket + 32 * MIN)) < MIN);
  assert.strictEqual(ok(w.gv('adminThuongDe', { examId: w.makeExam({ loai: 'LUYEN_TAP' }) })).loaiDe, 'LUYEN_TAP');
  const e19 = w.makeExam({ n: 19 });
  w.lam(e19, w.a, 0, { roi: 5 });
  assert.strictEqual(ok(w.gv('adminThuongDe', { examId: e19 })).khongXet.length, 0);
  assert.ok(!w.gv('adminThuongDe', { examId: 'KHONGCO' }).ok);
});

/* ---------------- F. Bật / tắt, tương thích (mục 5, 8) ---------------- */
t('K-F1 tắt CHO_THUONG_DIEM_CAO: không xét, không ghi, mọi chỗ ẩn khung / nền; dữ liệu giữ; bật lại thì hiện lại', () => {
  const w = world();
  const b = w.hs();
  nhom(w, [b]);
  w.lam(w.makeExam(), w.a, 10);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, w.a, 0);
  ok(w.call('nenTenChon', { nen: 'binhMinh' }));
  w.tua(HOUR); w.me(b);
  const n0 = w.td().length;
  w.set({ CHO_THUONG_DIEM_CAO: 'KHONG' });
  const ban = ok(w.call('nhomCuaEm', {}, b)).ban.find((x) => !x.toi);
  assert.ok(!ban.vang && !ban.nen, 'tắt mà Nhóm vẫn khung/nền');
  assert.strictEqual(w.me(b).td, undefined);
  assert.ok(!w.call('vinhDanhAn', { an: true }).ok);
  const e2 = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  assert.strictEqual(th(w.lam(e2, w.a, 0)), undefined);
  w.tua(HOUR); w.me(b);
  assert.strictEqual(w.td().length, n0, 'tắt mà vẫn ghi ThuongDiem');
  assert.strictEqual(ok(w.gv('adminOverview')).thuong, null);
  w.set({ CHO_THUONG_DIEM_CAO: 'CO' });
  const v = w.me(b).td;
  assert.strictEqual(v.de.length >= 1, true, 'bật lại không hiện');
  if (w.dinh(e2).length) note('K-TAT', 'đề có bảng mở lúc công tắc TẮT vẫn được xét Đỉnh khi bật lại (trong 7 ngày) — đặc tả chỉ nói "tắt thì không xét"; chấp nhận được nhưng ghi lại cho thầy biết');
});

t('K-F2 tắt Thành tích (CHO_THANH_TICH = KHONG): thưởng tắt theo, lệnh học sinh báo tắt, không vỡ', () => {
  const w = world();
  w.set({ CHO_THANH_TICH: 'KHONG' });
  w.lam(w.makeExam(), w.a, 10);
  const r = w.lam(w.makeExam(), w.a, 0);
  assert.ok(!r.xp || !r.xp.thuong);
  assert.ok(!w.call('nenTenChon', { nen: '' }).ok);
  assert.strictEqual(w.td().length, 0);
  ok(w.call('bootstrap')); ok(w.call('xpMe'));
});

t('K-F3 trang tính cũ: thiếu sheet ThuongDiem và cột nenTen — xét Đỉnh, chọn nền, ẩn tên, Nhóm, thầy xem / bỏ đều chạy', () => {
  const w = world();
  const b = w.hs();
  nhom(w, [b]);
  { const d = w.g._sheets.ThanhTich._data(), cot = d[0].indexOf('Nền tên (JSON)'); d.forEach((r) => r.splice(cot)); }
  delete w.g._sheets.ThuongDiem;
  clearCache(w.g);
  const e = w.makeExam({ ketThuc: w.now() + 30 * MIN });
  w.lam(e, b, 0); // mốc, không ghi
  ok(w.call('vinhDanhAn', { an: false }, b));
  ok(w.call('nhomCuaEm', {}, b));
  w.tua(HOUR);
  const v = w.me(b).td;
  assert.strictEqual(v.vang, true, 'thiếu sheet: không xét được Đỉnh');
  const d = ok(w.gv('adminThuongDe', { examId: e }));
  ok(w.gv('adminThuongBo', { id: d.dinh[0].id }));
  ok(w.gv('adminOverview'));
});

t('K-F4 số lần đọc Sheet khi nộp bài Kiểm tra không có Bứt phá: bật thưởng không đọc thêm KetQua so với tắt', () => {
  const w = world();
  const b = w.hs(), c = w.hs();
  w.lam(w.makeExam(), b, 0); w.lam(w.makeExam(), c, 0);
  const doc = (h, bat) => {
    w.set({ CHO_THUONG_DIEM_CAO: bat ? 'CO' : 'KHONG' });
    const e = w.makeExam();
    const s = ok(w.call('startExam', { examId: e, mucTieu: '' }, h));
    w.g._tua(12 * MIN);
    const ans = {}; s.questions.forEach((q) => { ans[q.stt] = w.qs[q.stt - 1].dapAn; });
    w.g._resetStats();
    ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h));
    return Object.assign({}, w.g._stats.reads);
  };
  const tat = doc(b, false), bat = doc(c, true);
  assert.strictEqual(bat.KetQua || 0, tat.KetQua || 0, 'đọc KetQua: tắt ' + tat.KetQua + ', bật ' + bat.KetQua);
  const tong = (o) => Object.values(o).reduce((s, x) => s + x, 0);
  if (tong(bat) > tong(tat)) note('K-DOC', 'nộp bài khi bật thưởng đọc Sheet ' + tong(bat) + ' lần, khi tắt ' + tong(tat) + ' lần (' + JSON.stringify(bat) + ' / ' + JSON.stringify(tat) + ')');
});

console.log(`\npha17-kiem-thu: ${passed} ca đạt, ${failed} ca không đạt, ${noted} ghi nhận`);
if (notes.length) console.log('Ghi nhận:\n- ' + notes.join('\n- '));
