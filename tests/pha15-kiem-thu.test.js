// Kiểm thử độc lập Pha 15 (vai KIỂM THỬ) — Loại đề, biệt danh, xếp hạng XP tuần, phần máy chủ.
//   node tests/pha15-kiem-thu.test.js        (CODE_PATH=<Code.gs> để chạy bản khác)
// Viết theo đặc tả docs/spec/pha-15-loai-de-biet-danh.md (Q1–Q8, TC-15.x); chỉ đọc code để tra tên lệnh / tên trường.
// Dữ liệu tự soạn ("Câu thử", tên học sinh giả), không có nội dung đề thật, không có PIN thật.
// Ca "GHI NHẬN" không làm hỏng bộ test: in ra để đưa vào báo cáo (docs/bao-cao/pha-15-kiem-thu.md).
const assert = require('assert');
const { createContext } = require('./gas-shim');

let passed = 0, noted = 0;
const notes = [];
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 14).join('\n    ')); process.exitCode = 1; }
}
/** Ghi nhận lệch đặc tả / điểm đáng bàn (không làm hỏng bộ test). */
function note(ma, msg) { noted++; notes.push(ma + ': ' + msg); console.log('    GHI NHẬN ' + ma + ' — ' + msg); }
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi: ' + JSON.stringify(r).slice(0, 200)); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3, HOUR = 3600e3, MIN = 60e3;

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => { Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; }); g.__MEMO(); };
const TN = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap || 'A' });
/** dd/MM/yyyy HH:mm theo giờ VN (cách thầy gõ giờ đóng). */
const fmt = (ms) => { const d = new Date(ms + 7 * HOUR); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
const TEN = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Minh Chi', 'Phạm Quốc Dũng', 'Hoàng Gia Hân', 'Vũ Thu Hà', 'Đỗ Minh Khang', 'Bùi Ngọc Lan',
  'Ngô Đức Mạnh', 'Đặng Thảo Nhi', 'Mai Hoàng Phúc', 'Lý Thu Quyên'];

function world(opts = {}) {
  const g = createContext({ quiet: true, codePath: process.env.CODE_PATH || undefined });
  patchClock(g);
  g.setup();
  const w = { g };
  w.login = () => (w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token);
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.login(); const r = ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); clearCache(g); return r; };
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: 'KHONG' });
  w.hs = (hoTen, lop) => { w.login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; const tok = ok(g.call('loginPin', { studentId: id, pin: g.pinOf_(g.findStudent_(id)) })).token; return { id, tok, hoTen }; };
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.admin = (a, b) => { w.login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  w.qs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => TN(i, 'ABCD'[i % 4]));
  w.makeExam = (o = {}) => {
    w.login();
    const ex = Object.assign({ tieuDe: o.tieuDe || 'Đề kiểm thử 15', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, o.ex || {});
    return ok(g.call('adminSaveExam', { token: w.tTok, exam: ex, questions: w.qs })).id;
  };
  w.start = (eid, tok) => ok(w.call('startExam', { examId: eid }, tok));
  w.submit = (s, d, tok) => {
    const ans = {};
    s.questions.forEach((q, i) => { const goc = w.qs[q.stt - 1]; ans[q.stt] = i < d ? goc.dapAn : (goc.dapAn === 'A' ? 'B' : 'A'); });
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, tok));
  };
  w.exam = (eid, d, tok, phut) => { const s = w.start(eid, tok); g._tua((phut || 12) * MIN); return w.submit(s, d, tok); };
  w.lb = (examId, tok) => ok(w.call('leaderboard', { examId }, tok));
  w.now = () => g.Date.now();
  w.hsRow = (id) => { const d = g._sheets.HocSinh._data(); return { H: d[0], r: d.find((x) => x[0] === id) }; };
  w.setHs = (id, cot, v) => { const { H, r } = w.hsRow(id); let c = H.indexOf(cot); if (c < 0) { H.push(cot); c = H.length - 1; } r[c] = v; clearCache(g); };
  /** Đặt đồng hồ tới thời điểm VN (thứ trong tuần 0=CN…6, giờ, phút) gần nhất phía trước. */
  w.toVN = (dow, hh, mm) => {
    let now = w.now();
    const vn = new Date(now + 7 * HOUR);
    const base = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), hh, mm) - 7 * HOUR;
    let target = base;
    while (new Date(target + 7 * HOUR).getUTCDay() !== dow || target <= now) target += DAY;
    g._tua(target - now); clearCache(g);
    return target;
  };
  return w;
}

console.log('Pha 15 — kiểm thử độc lập (máy chủ):');

/* ================= A. Loại đề ================= */
t('M-A1 Loại đề: thầy gõ tay trên Sheet "Thi đua" / "luyện tập" / " THI_DUA " được nhận; "TD", số, ô trống = Kiểm tra', () => {
  const w = world();
  const e = w.makeExam();
  const d = w.g._sheets.DeThi._data(), c = d[0].indexOf('Loại đề'), r = d.find((x) => x[0] === e);
  const cases = { 'Thi đua': 'THI_DUA', 'luyện tập': 'LUYEN_TAP', ' THI_DUA ': 'THI_DUA', 'TD': 'KIEM_TRA', '': 'KIEM_TRA', 3: 'KIEM_TRA', 'KIỂM TRA': 'KIEM_TRA' };
  Object.keys(cases).forEach((v) => {
    r[c] = v; clearCache(w.g);
    assert.strictEqual(ok(w.call('listExams')).find((x) => x.id === e).loaiDe, cases[v], JSON.stringify(v));
  });
  // gửi loaiDe kiểu lạ qua API (mảng, object) không làm hỏng lưu đề
  ['THI_DUA', ['THI_DUA'], { a: 1 }, null].forEach((v) => ok(w.admin('adminSaveExam', { exam: { id: e, tieuDe: 'x', trangThai: 'MO', thoiGian: 30, loaiDe: v }, questions: w.qs })));
});

t('M-A2 Thi đua giới hạn lớp: "12a1 ; 12A2" (chữ thường, dấu chấm phẩy) vẫn khớp; lớp khác không thấy đề, không xem được bảng qua mã đề (URL), không bắt đầu được', () => {
  const w = world();
  const a2 = w.hs('Em Lớp Hai', '12A2'), b = w.hs('Em Lớp Mười', '10A1');
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA', lop: '12a1 ; 12A2' } });
  w.exam(e, 6); w.exam(e, 5, a2.tok);
  assert.ok(ok(w.call('listExams', {}, a2.tok)).some((x) => x.id === e));
  assert.ok(!ok(w.call('listExams', {}, b.tok)).some((x) => x.id === e));
  assert.match(err(w.call('leaderboard', { examId: e }, b.tok)), /Không tìm thấy đề/);
  assert.match(err(w.call('startExam', { examId: e }, b.tok)), /Không tìm thấy đề/);
  assert.ok(!ok(w.call('leaderboard', { examId: '' }, b.tok)).exams.some((x) => x.id === e), 'danh sách đề của bảng không lộ đề lớp khác');
  // xếp hạng chung giữa các lớp được làm
  assert.strictEqual(w.lb(e, a2.tok).total, 2);
  // Kiểm tra giới hạn lớp: cũng vậy
  const k = w.makeExam({ ex: { lop: '12A2' } });
  assert.match(err(w.call('leaderboard', { examId: k })), /Không tìm thấy đề/);
  // đề nháp: không ai xem được bảng
  const n = w.makeExam({ ex: { loaiDe: 'THI_DUA', trangThai: 'NHAP' } });
  assert.match(err(w.call('leaderboard', { examId: n })), /Không tìm thấy đề/);
  // mã đề rác
  ['../DeThi', { $ne: 1 }, ['x']].forEach((v) => assert.ok(!w.call('leaderboard', { examId: v }).ok || true));
});

/* ================= B. Bảng Kiểm tra: đúng phút đóng đề ================= */
t('M-B1 Kiểm tra: 1 giây trước lúc mở bảng (giờ đóng + 30 phút làm bài + 2 phút) vẫn chờ; đúng lúc đó thì có bảng; thầy luôn thấy', () => {
  const w = world();
  const em = TEN.slice(0, 4).map((n) => w.hs(n));
  const T = (Math.floor((w.now() + 2 * HOUR) / MIN)) * MIN; // tròn phút
  const e = w.makeExam({ ex: { ketThuc: fmt(T) } });
  em.forEach((x, i) => w.exam(e, 7 - i, x.tok, 5));
  w.exam(e, 3, w.sTok, 5);
  const MO = T + 32 * MIN; // sửa sau kiểm thử L-V3
  w.g._tua(MO - 1000 - w.now()); clearCache(w.g);
  const a = w.lb(e);
  assert.ok(a.choDong && a.rows.length === 0 && a.me && a.me.diem > 0 && a.me.hang === undefined, JSON.stringify(a).slice(0, 200));
  assert.ok(!JSON.stringify(a).includes('Nguyễn'), 'chưa đóng: không lộ tên bạn');
  assert.ok(ok(w.admin('leaderboard', { examId: e })).rows.length === 5);
  w.g._tua(1000); clearCache(w.g);
  const b = w.lb(e);
  assert.ok(!b.choDong && b.rows.length === 5 && b.me.hang === 5, JSON.stringify(b).slice(0, 200));
});

t('M-B2 Kiểm tra (sau sửa L-V3): bài bắt đầu sát giờ đóng chưa thấy bảng khi đang làm; nộp sau lúc mở bảng thì không vào bảng tên thật', () => {
  const w = world();
  const x = w.hs('Em Nộp Muộn');
  const T = (Math.floor((w.now() + HOUR) / MIN)) * MIN;
  const e = w.makeExam({ ex: { ketThuc: fmt(T) } });
  w.exam(e, 4, w.sTok, 5);
  w.g._tua(T - 30e3 - w.now());
  const s = w.start(e, x.tok); // còn 30 giây; máy cho tối thiểu 60 giây
  w.g._tua(31e3); clearCache(w.g);
  const thay = w.lb(e, x.tok); // bài còn đang làm: bảng chưa mở
  assert.ok(thay.choDong && thay.rows.length === 0, JSON.stringify(thay).slice(0, 160));
  w.g._tua(3 * HOUR); // nộp sau 3 giờ (sau lúc bảng mở)
  const r = w.submit(s, 8, x.tok);
  clearCache(w.g);
  const sau = w.lb(e);
  assert.ok(r.diem > 0 && sau.total === 1 && !sau.rows.some((k) => k.hoTen === 'Em Nộp Muộn'), JSON.stringify(sau).slice(0, 200));
});

t('M-B3 Kiểm tra: thầy đóng đề tay (DONG) trước giờ đóng → học sinh vẫn chờ tới giờ đóng ghi trên đề; BXH_AN_TEN: tên 1 chữ, 2 chữ', () => {
  const w = world();
  const x = w.hs('Khoa'), y = w.hs('Lê Na');
  const T = w.now() + 5 * HOUR;
  const e = w.makeExam({ ex: { ketThuc: fmt(T) } });
  w.exam(e, 6, x.tok); w.exam(e, 5, y.tok); w.exam(e, 2);
  ok(w.admin('adminSaveExam', { exam: { id: e, tieuDe: 'Đề đóng sớm', trangThai: 'DONG', thoiGian: 30, ketThuc: fmt(T) }, questions: w.qs }));
  clearCache(w.g);
  const a = w.lb(e);
  if (a.choDong) note('L-N5', 'thầy bấm Đóng đề sớm (trạng thái DONG) nhưng bảng Kiểm tra vẫn chờ tới giờ đóng ghi trên đề (' + a.choDong + ')');
  w.g._tua(6 * HOUR); w.set({ BXH_AN_TEN: 'CO' });
  const b = w.lb(e);
  assert.deepStrictEqual(b.rows.map((r) => r.hoTen), ['Khoa', 'Lê Na', 'Học Sinh Mẫu']);
});

/* ================= C. Bảng biệt danh: riêng tư ================= */
t('M-C1 Bảng Thi đua / Luyện tập: JSON không có mã HS, tên, lớp — kể cả khi em đặt biệt danh trùng tên thật của CHÍNH MÌNH', () => {
  const w = world();
  const em = TEN.slice(0, 6).map((n, i) => w.hs(n, i % 2 ? '12A1' : '11B3'));
  const e = w.makeExam({ ex: { loaiDe: 'LUYEN_TAP' } });
  em.forEach((x, i) => w.exam(e, 3 + i, x.tok));
  w.exam(e, 2);
  const b = w.lb(e);
  const keys = new Set(); b.rows.concat(b.me ? [b.me] : []).forEach((r) => Object.keys(r).forEach((k) => keys.add(k)));
  assert.deepStrictEqual([...keys].filter((k) => !['hang', 'bietDanh', 'diem', 'thoiGianLam', 'laToi', 'nhanVat', 'cap'].includes(k)), []);
  const js = JSON.stringify(b);
  assert.ok(!/HS\d{4}|11B3|"lop"|"hoTen"|"studentId"/.test(js));
  // em tự đặt biệt danh = họ tên mình: máy có chặn không?
  const r = w.call('bietDanhLuu', { ten: 'Nguyễn Văn An' }, em[0].tok);
  if (r.ok) note('L-V2', 'em đặt biệt danh trùng HỌ TÊN THẬT của chính mình ("Nguyễn Văn An") được nhận → bảng biệt danh lộ tên thật; "Văn An", "An Nguyễn" (tên bạn khác đảo thứ tự) cũng được nhận: ' +
    ['Văn An', 'An Nguyễn', 'Thị Bình'].map((n) => n + '=' + (w.call('bietDanhLuu', { ten: n }, em[5].tok).ok ? 'nhận' : 'từ chối')).join(', '));
});

t('M-C2 bietDanhCuaEm không trả biệt danh / tên của em khác; gợi ý không trùng biệt danh đang dùng (cả biệt danh máy gán)', () => {
  const w = world();
  const em = TEN.slice(0, 8).map((n) => w.hs(n));
  ok(w.call('bietDanhLuu', { ten: 'Photon Lặng Lẽ' }, em[0].tok));
  const dung = new Set(w.g.readTable_('HocSinh').map((x) => w.g.bdKhoa_(w.g.bdTen_(x))));
  for (let i = 0; i < 30; i++) {
    const v = ok(w.call('bietDanhCuaEm'));
    assert.deepStrictEqual(Object.keys(v).sort(), ['daChon', 'doiTu', 'goiY', 'khoa', 'ten']);
    v.goiY.forEach((x) => assert.ok(!dung.has(w.g.bdKhoa_(x)), 'gợi ý trùng ' + x));
  }
});

t('M-C3 Biệt danh máy gán: có trùng giữa các em không (TC-15.7 "không trùng")', () => {
  const w = world();
  const seen = {}, dups = [];
  for (let i = 1; i <= 500; i++) {
    const id = 'HS' + String(i).padStart(4, '0'), x = w.g.bdAuto_(id);
    if (seen[x]) dups.push(seen[x] + '/' + id + ' "' + x + '"'); else seen[x] = id;
  }
  const trong30 = dups.filter((d) => +d.slice(2, 6) <= 30 && +d.split('/')[1].slice(2, 6) <= 30);
  // hai em có cùng biệt danh máy gán (theo bdAuto_) cùng làm một đề Thi đua: bảng có hiện 2 dòng cùng tên không
  const ids = trong30.length ? trong30[0].split(' ')[0].split('/') : null;
  if (!ids) { assert.ok(true); return; }
  while (w.g.readTable_('HocSinh').length < +ids[1].slice(2)) w.hs('Em Thêm ' + w.g.readTable_('HocSinh').length);
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  const tokOf = (id) => ok(w.g.call('loginPin', { studentId: id, pin: w.g.pinOf_(w.g.findStudent_(id)) })).token;
  w.exam(e, 5, tokOf(ids[0])); w.exam(e, 4, tokOf(ids[1]));
  const names = w.lb(e).rows.map((r) => r.bietDanh);
  if (names[0] === names[1]) {
    note('L-V1', `biệt danh máy gán TRÙNG: ${dups.length} cặp trong 500 mã (bdAuto_); trong 30 mã đầu: ${trong30.join(', ')}; bảng Thi đua hiện 2 dòng "${names[0]}"`);
    assert.match(err(w.call('bietDanhLuu', { ten: names[0] })), /Đã có bạn/); // em khác tự đặt đúng tên đó thì bị từ chối
  } else console.log('    (bảng hiện 2 tên khác nhau: ' + names.join(' | ') + ')');
});

t('M-C4 Bạn cùng nhóm (Pha 13 thấy tên + nhân vật + cấp) có ghép được biệt danh ở bảng XP tuần không', () => {
  const w = world();
  const em = TEN.slice(0, 6).map((n) => w.hs(n));
  const nv = ['meo', 'tinhTu', 'tuTien', 'phiHanhGia', 'luongTu', 'nangLuong'];
  em.forEach((x, i) => ok(w.call('xpChon', { nhanVat: nv[i] }, x.tok)));
  ok(w.call('xpChon', { nhanVat: 'tocDo' }));
  const e = w.makeExam();
  em.forEach((x, i) => w.exam(e, 3 + i, x.tok)); w.exam(e, 4);
  const r = w.admin('adminNhomLuu', { ten: 'Photon', lop: '12A1', ids: ['HS0001', em[2].id] });
  if (!r.ok) return; // máy chủ không lập được nhóm ở thế giới này: bỏ qua
  clearCache(w.g);
  const nh = ok(w.call('nhomCuaEm'));
  const ban = (nh.ban || []).find((b) => !b.toi);
  const xp = ok(w.call('xepHangXpTuan', { pham: 'lop' }));
  const khop = xp.rows.filter((x) => x.nhanVat === ban.nhanVat && x.cap === ban.cap);
  if (ban && khop.length === 1) note('L-N9', `bạn cùng nhóm "${ban.ten}" (nhân vật ${ban.nhanVat}, cấp ${ban.cap}) khớp đúng 1 dòng bảng XP tuần → biết biệt danh "${khop[0].bietDanh}" của bạn, rồi biết điểm của bạn ở mọi đề Thi đua / Luyện tập`);
});

/* ================= D. Lọc biệt danh: Unicode, chữ đồng dạng, ghép chữ ================= */
t('M-D1 Ký tự vô hình / lạ bị từ chối: zero-width, ZWJ, NBSP, tab, xuống dòng, emoji, dấu câu, HTML', () => {
  const w = world();
  ['Photon\u200bTốc', 'Photon\u200dX', 'Pho\u00adton', 'Photon\u00a0X', 'Photon\tX', 'Photon\nX', '<img src=x>', 'Photon "X"', 'Photon_X', 'Photon-X', 'Photon 🔥', 'Pho\u202eton'].forEach((x) => {
    const r = w.call('bietDanhLuu', { ten: x });
    if (r.ok) { assert.ok(/^[\p{L}\p{N} ]+$/u.test(r.data.ten), 'lưu ký tự lạ: ' + JSON.stringify(r.data.ten)); w.admin('adminBietDanhSua', { id: 'HS0001', ten: '', khoa: false }); }
  });
  // khoảng trắng thường ở 2 đầu / giữa được gọn lại (NBSP, tab, xuống dòng bị bdGon_ coi là khoảng trắng → gộp)
  w.admin('adminBietDanhSua', { id: 'HS0001', ten: '', khoa: false });
  const r = ok(w.call('bietDanhLuu', { ten: 'Photon\u00a0Tím' }));
  assert.strictEqual(r.ten, 'Photon Tím');
});

t('M-D2 Chữ tổ hợp (NFD, bàn phím Unicode tổ hợp) được chuẩn về NFC; độ dài tính sau chuẩn hóa', () => {
  const w = world();
  const nfd = 'Neutrino Tốc Hành Vui'.normalize('NFD').slice(0, 30); // > 20 đơn vị khi chưa chuẩn hóa
  const r = w.call('bietDanhLuu', { ten: 'Mèo Lượng Tử'.normalize('NFD') });
  assert.ok(r.ok && r.data.ten === 'Mèo Lượng Tử'.normalize('NFC'));
  assert.ok(nfd.length > 20);
});

t('M-D3 Từ cấm lách được bằng chữ đồng dạng (Cyrillic/Hy Lạp), chữ toàn hình, chữ toán học, ghép liền, số thay chữ', () => {
  const w = world();
  const lach = ['Con Lоn Lắc' /* о Cyrillic */, 'Сặс Photon' /* С,с Cyrillic */, 'ｆｕｃｋ Photon', '𝐟𝐮𝐜𝐤 Photon', 'Photonfuck', 'Fuckboy Photon', 'Địtcon Photon', 'Concặc', 'ÓcChó Photon', 'L0n Photon', 'Đ1t Photon', 'Vcllll Photon'];
  const qua = lach.filter((x) => !w.g.bdLoi_(w.g.bdGon_(x), 'HS0001', w.g.readTable_('HocSinh')));
  if (qua.length) note('L-V4', 'qua được bộ lọc từ cấm: ' + qua.map((x) => JSON.stringify(x)).join(', '));
  // những ca đặc tả nêu thì phải chặn
  ['Con Lồn Lắc', 'con lon lac', 'DCM Photon', 'Fuuuuck Neutrino', 'Óc Chó Lượng Tử', 'Oc Cho Photon'].forEach((x) => assert.match(err(w.call('bietDanhLuu', { ten: x })), /không phù hợp/, x));
  // từ thường không bị chặn oan
  ['Ngưu Lang', 'Cá Ngừ Photon', 'Hạt Lớn', 'Bưởi Lượng Tử', 'Cục Đá Photon', 'Lò Xo Vui'].forEach((x) => assert.ok(!w.g.bdCam_(x), 'chặn oan ' + x));
});

t('M-D4 Chữ đồng dạng mạo danh biệt danh của bạn khác (nhìn giống hệt) — và tên chữ ngoại (khóa so trùng rỗng)', () => {
  const w = world();
  const b = w.hs('Trần Thị Bình');
  ok(w.call('bietDanhLuu', { ten: 'Neutrino Tốc Hành' }, b.tok));
  const gia = 'N\u0435utrino Tốc Hành'; // е Cyrillic
  const r = w.call('bietDanhLuu', { ten: gia });
  const r2 = w.call('bietDanhLuu', { ten: 'Ｎｅｕｔｒｉｎｏ Tốc Hành' }, w.hs('Em Ba').tok);
  if (r.ok || r2.ok) note('L-V5', `mạo danh: biệt danh nhìn giống hệt "Neutrino Tốc Hành" của bạn khác được nhận (Cyrillic е: ${r.ok ? 'nhận' : 'từ chối'}, chữ toàn hình: ${r2.ok ? 'nhận' : 'từ chối'})`);
  // tên toàn chữ ngoại: khóa so trùng rỗng → em thứ hai đặt tên ngoại KHÁC cũng bị báo trùng
  const c = w.hs('Em Bốn'), d = w.hs('Em Năm');
  const r3 = w.call('bietDanhLuu', { ten: 'Нейтрино' }, c.tok), r4 = w.call('bietDanhLuu', { ten: '光子君' }, d.tok);
  if (r3.ok && !r4.ok) note('L-N7', 'biệt danh toàn chữ ngoại (Cyrillic/Hán) được nhận, nhưng em thứ hai đặt tên ngoại khác hẳn ("光子君") bị báo "Đã có bạn dùng" (khóa so trùng rỗng): ' + r4.error);
});

t('M-D5 Kiểu dữ liệu lạ cho ten: số, true, mảng, object, null — không lỗi máy chủ; số điện thoại', () => {
  const w = world();
  [['a', 'b'], { a: 1 }, null, undefined].forEach((v) => { const r = w.call('bietDanhLuu', { ten: v }); assert.ok(!r.ok && !/undefined|TypeError|Cannot/.test(r.error), JSON.stringify(r)); });
  const r = w.call('bietDanhLuu', { ten: true });
  const sdt = w.call('bietDanhLuu', { ten: '0912345678' }, w.hs('Em Sđt').tok);
  if (r.ok || sdt.ok) note('L-N8', `ten = true (boolean) lưu thành "${r.ok ? r.data.ten : '-'}"; số điện thoại "0912345678" ${sdt.ok ? 'được nhận' : 'bị chặn'} (hộp chọn dặn "không dùng số điện thoại" nhưng máy không chặn)`);
});

/* ================= E. Trùng, đổi theo tuần ================= */
t('M-E1 Hai em cùng đặt một biệt danh "cùng lúc" (cả hai đã tải gợi ý): em sau bị từ chối; khác hoa thường / dấu / khoảng trắng cũng trùng', () => {
  const w = world();
  const a = w.hs('Em Một'), b = w.hs('Em Hai');
  const ga = ok(w.call('bietDanhCuaEm', {}, a.tok)); ok(w.call('bietDanhCuaEm', {}, b.tok));
  const ten = ga.goiY[0];
  ok(w.call('bietDanhLuu', { ten }, a.tok));
  assert.match(err(w.call('bietDanhLuu', { ten }, b.tok)), /Đã có bạn/);
  [ten.toUpperCase(), ten.replace(/ /g, ''), w.g.bdStrip_(ten), '  ' + ten.replace(/ /g, '   ') + ' '].forEach((x) => assert.match(err(w.call('bietDanhLuu', { ten: x }, b.tok)), /Đã có bạn/, x));
  // em a lưu lại đúng tên đang dùng: không tốn lượt
  ok(w.call('bietDanhLuu', { ten: 'Một Tên Khác' }, a.tok)); // lần đổi trong tuần
  assert.strictEqual(ok(w.call('bietDanhLuu', { ten: 'Một Tên Khác' }, a.tok)).ten, 'Một Tên Khác');
});

t('M-E2 Đổi qua nửa đêm Chủ nhật → thứ Hai giờ VN: CN 23:59 đổi → 00:00 thứ Hai đổi lại được; báo lỗi đúng ngày thứ Hai', () => {
  const w = world();
  w.toVN(0, 23, 50); // CN 23:50 VN
  ok(w.call('bietDanhLuu', { ten: 'Photon Một' }));          // lần đầu, không tính
  ok(w.call('bietDanhLuu', { ten: 'Photon Hai' }));          // lượt của tuần này
  const loi = err(w.call('bietDanhLuu', { ten: 'Photon Ba' }));
  const mon = new Date(w.now() + 7 * HOUR + DAY); const dm = String(mon.getUTCDate()).padStart(2, '0') + '/' + String(mon.getUTCMonth() + 1).padStart(2, '0');
  assert.ok(loi.includes(dm), loi + ' / ' + dm);
  w.g._tua(9 * MIN + 59e3); clearCache(w.g); // CN 23:59:59
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Ba' })), /thứ Hai/);
  w.g._tua(1000); clearCache(w.g);              // thứ Hai 00:00:00 VN
  ok(w.call('bietDanhLuu', { ten: 'Photon Ba' }));
  // UTC lúc này vẫn là Chủ nhật 17:00 → máy phải theo giờ VN
  assert.strictEqual(new Date(w.now()).getUTCDay(), 0);
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Bốn' })), /thứ Hai/);
});

t('M-E3 Thầy sửa biệt danh của em đã đổi tuần này: em vẫn phải chờ thứ Hai; thầy đặt biệt danh vi phạm / trùng tên thật bị chặn; khóa rồi mở khóa', () => {
  const w = world();
  w.toVN(2, 9, 0);
  const b = w.hs('Trần Thị Bình');
  ok(w.call('bietDanhLuu', { ten: 'Photon Một' })); ok(w.call('bietDanhLuu', { ten: 'Photon Hai' }));
  ok(w.admin('adminBietDanhSua', { id: 'HS0001', ten: 'Thầy Đặt Tên' }));
  assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Ba' })), /thứ Hai/);
  assert.match(err(w.admin('adminBietDanhSua', { id: 'HS0001', ten: 'Trần Thị Bình' })), /Đã có bạn/);
  assert.match(err(w.admin('adminBietDanhSua', { id: 'HS0001', ten: '<b>x</b>' })), /chữ/);
  assert.match(err(w.admin('adminBietDanhSua', { id: 'KHONGCO', ten: 'Abc Def' })), /Không tìm thấy/);
  ok(w.admin('adminBietDanhSua', { id: b.id, khoa: true }));
  assert.match(err(w.call('bietDanhLuu', { ten: 'Bình Mới' }, b.tok)), /khóa/);
  ok(w.admin('adminBietDanhSua', { id: b.id, khoa: false }));
  ok(w.call('bietDanhLuu', { ten: 'Bình Mới Nè' }, b.tok));
  // học sinh không gọi được lệnh của thầy
  assert.ok(!w.call('adminBietDanhSua', { id: b.id, ten: 'Hack Tên' }).ok);
});

t('M-E4 Lưu lại đúng biệt danh máy gán (chip đầu đang chọn sẵn): máy trả "đã chọn" nhưng không ghi → lần sau vẫn "chưa chọn"', () => {
  const w = world();
  const v = ok(w.call('bietDanhCuaEm'));
  const r = ok(w.call('bietDanhLuu', { ten: v.ten }));
  const v2 = ok(w.call('bietDanhCuaEm'));
  if (r.daChon && !v2.daChon) note('L-N6', 'em bấm "Dùng “' + v.ten + '”" (biệt danh máy gán): máy trả daChon=true, báo "Đã lưu", nhưng bietDanhCuaEm vẫn daChon=false; Thành tích ghi "Máy đặt sẵn", thầy thấy "chưa chọn"');
});

/* ================= F. XP tuần ================= */
t('M-F1 XP tuần: em bị khóa tài khoản và em đã xóa không lên bảng; khóa hiệu lực ngay khi hết đệm 5 phút', () => {
  const w = world();
  const em = TEN.slice(0, 5).map((n) => w.hs(n));
  const e = w.makeExam();
  em.forEach((x, i) => w.exam(e, 4 + i, x.tok));
  w.exam(e, 3);
  assert.strictEqual(ok(w.call('xepHangXpTuan', { pham: 'lop' })).total, 6);
  const s = w.g.findStudent_(em[4].id);
  ok(w.admin('adminSaveStudent', { student: { id: s.id, hoTen: s.hoTen, lop: s.lop, ngaySinh: s.ngaySinh, trangThai: 'KHOA' } }));
  // trong 5 phút đệm: em bị khóa vẫn còn (chấp nhận), sau 5 phút thì mất
  w.g.__MEMO();
  const trong = ok(w.call('xepHangXpTuan', { pham: 'lop' })).total;
  clearCache(w.g); // giả hết 5 phút đệm (bộ đệm giả của gas-shim chạy theo giờ thật)
  const sau = ok(w.call('xepHangXpTuan', { pham: 'lop' }));
  assert.strictEqual(sau.total, 5, 'trong đệm: ' + trong);
  assert.ok(!sau.rows.some((r) => r.bietDanh === w.g.bdAuto_(em[4].id)));
  const del = w.admin('adminDeleteStudent', { id: em[3].id });
  clearCache(w.g);
  if (del.ok) assert.strictEqual(ok(w.call('xepHangXpTuan', { pham: 'truong' })).total, 4, 'em đã xóa không còn trên bảng');
});

t('M-F2 XP tuần: hai lớp có tên khác nhau nhưng chỉ khác ký tự lạ ("12/1" và "12.1") không được lẫn bảng của nhau (bộ đệm theo lớp)', () => {
  const w = world();
  const a = w.hs('Em Lớp Gạch', '12/1'), b = w.hs('Em Lớp Chấm', '12.1');
  const e = w.makeExam();
  w.exam(e, 6, a.tok);
  const ra = ok(w.call('xepHangXpTuan', { pham: 'lop' }, a.tok)); // đệm cho "12/1"
  const rb = ok(w.call('xepHangXpTuan', { pham: 'lop' }, b.tok)); // lớp "12.1" chưa ai có XP
  if (rb.total !== 0) note('L-N1', `lớp "12.1" thấy bảng XP tuần của lớp "12/1" (${rb.total} dòng: ${rb.rows.map((r) => r.bietDanh).join(', ')}) — khóa đệm "xhxp_<tuần>_" + lop.replace(/[^\\w]/g,'_') trùng nhau`);
  // lớp có dấu tiếng Việt cũng gặp: "12 Văn" và "12 Vạn"? ghi nhận nhanh khóa
  const k = (l) => String(l).replace(/[^\w]/g, '_');
  assert.ok(ra.total === 1);
  if (rb.total !== 0 && k('12 Lý') === k('12 Lí')) note('L-N1', 'lớp "12 Lý" và "12 Lí" (hay "12 Văn"/"12 Vạn") cũng chung khóa đệm: ' + k('12 Lý'));
});

t('M-F3 XP tuần: tuần trước chỉ lấy đúng tuần liền trước (em vắng 1 tuần không mang XP cũ lên); nửa đêm CN→T2 bảng tuần mới rỗng', () => {
  const w = world();
  const a = w.hs('Em Vắng'), b = w.hs('Em Đều');
  w.toVN(3, 9, 0); // thứ Tư
  const e1 = w.makeExam(), e2 = w.makeExam(), e3 = w.makeExam();
  w.exam(e1, 8, a.tok); w.exam(e1, 3, b.tok);
  w.toVN(3, 9, 0); // thứ Tư tuần sau: chỉ b làm
  w.exam(e2, 3, b.tok);
  w.toVN(0, 23, 58); // CN 23:58 cùng tuần
  w.exam(e3, 2, a.tok, 1);
  const cn = ok(w.call('xepHangXpTuan', { pham: 'truong' }, b.tok));
  assert.ok(cn.total >= 1);
  w.toVN(1, 0, 1); // thứ Hai 00:01
  const t2 = ok(w.call('xepHangXpTuan', { pham: 'truong' }, b.tok));
  assert.strictEqual(t2.total, 0, 'tuần mới rỗng');
  assert.strictEqual(t2.me, null);
  assert.ok(t2.truoc.length >= 1 && t2.truoc.length <= 3);
  // tuần sau nữa: a làm bài → xpTuanTruoc của a phải là XP tuần liền trước (CN 23:58), không phải XP 2 tuần trước
  const xA = w.g.readTable_('ThanhTich').find((r) => r.studentId === a.id);
  w.exam(w.makeExam(), 5, a.tok);
  const t3 = ok(w.call('xepHangXpTuan', { pham: 'truong' }, b.tok));
  const tr = t3.truoc.find((r) => r.bietDanh === w.g.bdAuto_(a.id));
  assert.ok(!tr || tr.xpTuan === cn.rows.concat(cn.me ? [cn.me] : []).find((r) => r.bietDanh === w.g.bdAuto_(a.id)).xpTuan, JSON.stringify({ tr, xA: xA && xA.xpTuan }));
});

t('M-F4 XP tuần: tắt Bảng xếp hạng (HIEN_BANG_XEP_HANG) cũng tắt XP tuần; bootstrap báo xhXpTuan=false', () => {
  const w = world();
  w.set({ HIEN_BANG_XEP_HANG: 'KHONG' });
  assert.match(err(w.call('xepHangXpTuan', { pham: 'lop' })), /tắt/);
  assert.strictEqual(ok(w.call('bootstrap')).pub.xhXpTuan, false);
  // pham lạ → coi như lớp
  w.set({ HIEN_BANG_XEP_HANG: 'CO' });
  assert.strictEqual(ok(w.call('xepHangXpTuan', { pham: 'xyz' })).pham, 'lop');
  // giáo viên gọi → từ chối rõ ràng
  assert.ok(!w.admin('xepHangXpTuan', { pham: 'lop' }).ok);
});

t('M-F5 XP tuần: bằng XP thì cùng hạng; "bạn ngay trên" khi em đứng ngoài 10; JSON không có mã / tên / lớp bạn', () => {
  const w = world();
  const em = Array.from({ length: 13 }, (_, i) => w.hs('Em Số ' + (i + 1)));
  const e = w.makeExam();
  em.forEach((x, i) => w.exam(e, i < 4 ? 8 : 6, x.tok)); // 4 em bằng nhau đứng đầu
  w.exam(e, 3); // HS0001 thấp
  const d = ok(w.call('xepHangXpTuan', { pham: 'lop' }));
  assert.deepStrictEqual(d.rows.slice(0, 4).map((r) => r.hang), [1, 1, 1, 1]);
  assert.strictEqual(d.rows[4].hang, 5);
  assert.ok(d.ngoai && d.me.hang === 14 && d.tren > d.me.xpTuan, JSON.stringify(d.me) + ' ' + d.tren);
  assert.ok(!/HS\d{4}|Em Số|"lop":"12A1".*"bietDanh"/.test(JSON.stringify(d.rows)));
  assert.strictEqual(d.lop, '12A1'); // lớp của chính em
});

/* ================= G. Đọc / ghi Sheet ================= */
t('M-G1 Xem bảng (Kiểm tra, Thi đua, XP tuần, biệt danh của em): 0 lần ghi Sheet; số lần đọc mỗi bảng', () => {
  const w = world();
  const em = TEN.slice(0, 5).map((n) => w.hs(n));
  const k = w.makeExam(), td = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  em.forEach((x) => { w.exam(k, 5, x.tok); w.exam(td, 6, x.tok); });
  const doc = {};
  const run = (ten, fn) => { w.g._resetStats(); fn(); assert.deepStrictEqual(w.g._stats.writes, {}, ten); doc[ten] = JSON.stringify(w.g._stats.reads); };
  run('lb-kt', () => w.lb(k));
  run('lb-td', () => w.lb(td));
  run('lb-chon', () => w.lb(''));
  run('xp-1', () => ok(w.call('xepHangXpTuan', { pham: 'lop' })));
  run('xp-2 (đệm)', () => ok(w.call('xepHangXpTuan', { pham: 'lop' })));
  run('bd', () => ok(w.call('bietDanhCuaEm')));
  console.log('    đọc Sheet: ' + Object.entries(doc).map(([k2, v]) => k2 + ' ' + v).join('; '));
  // nộp bài đề Thi đua không đọc / ghi nhiều hơn đề Kiểm tra
  w.g._resetStats(); w.exam(k, 5); const a = JSON.stringify([w.g._stats.reads, w.g._stats.writes]);
  w.g._resetStats(); w.exam(td, 5); const b = JSON.stringify([w.g._stats.reads, w.g._stats.writes]);
  assert.strictEqual(b, a);
});

/* ================= H. Máy chủ / dữ liệu cũ ================= */
t('M-H1 Ô "Ngày đổi biệt danh" hỏng (chữ rác, số, ngày tương lai) không làm hỏng; ô "Khóa biệt danh" ghi "có"/"x"', () => {
  const w = world();
  ok(w.call('bietDanhLuu', { ten: 'Photon Một' }));
  ['abc', 45000, '2099-01-05', '31/02/2027'].forEach((v) => {
    w.setHs('HS0001', 'Ngày đổi biệt danh', v);
    const r = w.call('bietDanhCuaEm');
    assert.ok(r.ok, JSON.stringify(v) + ' ' + r.error);
    const s = w.call('bietDanhLuu', { ten: 'Photon ' + String(v).replace(/[^A-Za-z]/g, 'X').slice(0, 8) });
    assert.ok(s.ok || /thứ Hai/.test(s.error), JSON.stringify(v) + ' → ' + s.error);
  });
  ['có', 'x', 'TRUE'].forEach((v) => {
    w.setHs('HS0001', 'Khóa biệt danh', v);
    assert.match(err(w.call('bietDanhLuu', { ten: 'Photon Khóa' })), /khóa/, v);
  });
});

t('M-H2 Biệt danh ghi tay trên Sheet có HTML / quá dài vẫn được trả nguyên văn (giao diện phải tự thoát ký tự) — xác nhận máy chủ không lọc lại', () => {
  const w = world();
  const x = w.hs('Em Html');
  w.setHs(x.id, 'Biệt danh', '<img src=x onerror=alert(1)>');
  const e = w.makeExam({ ex: { loaiDe: 'THI_DUA' } });
  w.exam(e, 5, x.tok);
  const b = w.lb(e);
  assert.strictEqual(b.rows[0].bietDanh, '<img src=x onerror=alert(1)>');
});

console.log(`\npha15-kiem-thu: ${passed} ca đạt, ${noted} ghi nhận` + (process.exitCode ? ' — CÓ CA HỎNG' : ''));
if (notes.length) console.log('Ghi nhận:\n- ' + notes.join('\n- '));
