// Kiểm thử độc lập Pha 16 (vai KIỂM THỬ) — Học cùng nhau, phần máy chủ: ca biên người làm chưa thử.
//   node tests/pha16-kiem-thu.test.js        (CODE_PATH=<Code.gs> để chạy bản khác; ONLY=<chuỗi> để chạy một ca)
// Viết theo đặc tả docs/spec/pha-16-hoc-cung-nhau.md (Q1–Q8, TC-16.x); chỉ đọc code để tra tên lệnh / tên trường.
// Dữ liệu tự soạn ("Câu thử", tên học sinh giả), không có nội dung đề thật, không có PIN thật.
// Ca "GHI NHẬN" không làm hỏng bộ test: in ra lỗi tìm thấy để đưa vào báo cáo (docs/bao-cao/pha-16-kiem-thu.md).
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
const DAY = 86400e3, HOUR = 3600e3, MIN = 60e3, M15 = 15 * MIN;
const jpg = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(Math.max(0, n - 4), 7)]).toString('base64');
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
const TEN = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Minh Chi', 'Phạm Quốc Dũng', 'Hoàng Gia Hân', 'Vũ Thu Hà', 'Đỗ Minh Khang', 'Bùi Ngọc Lan'];

function world() {
  const g = createContext({ quiet: true, codePath: process.env.CODE_PATH || undefined });
  patchClock(g);
  g.setup();
  const w = { g };
  const login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  login();
  w.set = (o) => { login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG' });
  let k = 0;
  w.hs = (hoTen, lop) => { login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen: hoTen || TEN[k++ % TEN.length], lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; return w.relog({ id }); };
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.a = w.relog({ id: 'HS0001' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, h) => g.call(a, Object.assign({ token: (h || w.a).tok }, b || {}));
  w.gv = (a, b) => { login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i + ' về con lắc', A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap, loiGiai: 'Lời giải thử ' + i });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B')];
  w.makeExam = (o = {}) => { login(); return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'Đề KT16', trangThai: 'MO', thoiGian: 30, hienLoiGiai: o.hien || 'NGAY', loaiDe: o.loai || 'LUYEN_TAP', ketThuc: o.ketThuc || '', soLanLam: 9 }, questions: o.qs || w.qs })).id; };
  w.lam = (eid, h, sai = [1, 2]) => {
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, h));
    const ans = {};
    s.questions.forEach((q) => { const d = w.qs[q.stt - 1].dapAn; ans[q.stt] = sai.includes(q.stt) ? (d === 'A' ? 'B' : 'A') : d; });
    g._tua(12 * MIN);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h));
  };
  w.table = (name) => { const d = g._sheets[name] ? g._sheets[name]._data() : [[]]; return d.slice(1).map((r) => Object.fromEntries(d[0].map((hh, i) => [hh, r[i]]))); };
  w.xp = (sid) => { const r = w.table('ThanhTich').find((x) => x['Mã HS'] === sid); return r ? +r['Tổng XP'] || 0 : 0; };
  w.log = (sid, ma) => w.table('NhatKyXP').filter((x) => x['Mã HS'] === sid && (!ma || x['Loại'] === ma));
  w.gx = (sid) => w.log(sid, 'GIANG').reduce((s, r) => s + (+r.XP), 0);
  w.now = () => g.Date.now();
  /** Tua tới hh:mm giờ VN sắp tới (hôm nay nếu còn, không thì mai). */
  w.toVN = (h, m = 0) => {
    const now = w.now(), vn = new Date(now + 7 * HOUR);
    const cur = (vn.getUTCHours() * 60 + vn.getUTCMinutes()) * MIN + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds();
    let d = (h * 60 + m) * MIN - cur; if (d <= 0) d += DAY;
    g._tua(d); clearCache(g);
  };
  w.toVN(9, 0);
  return w;
}
function nhom(w, k, ten) {
  const v = ok(w.call('nhomTao', { ten: ten || 'Photon' }));
  const ban = [];
  for (let i = 0; i < k; i++) { const b = w.hs(); ok(w.call('nhomVao', { ma: v.ma }, b)); ban.push(b); }
  return { gid: v.id, ma: v.ma, ban };
}
const keyOf = (eid, stt) => eid + '#' + stt;
const H = (w, e, s, h, extra) => w.call('hoiDapHoi', Object.assign({ key: keyOf(e, s), noiDung: 'Câu ' + s + ' mình chưa hiểu chỗ này' }, extra || {}), h);
const G = (w, id, h, extra) => w.call('hoiDapGiang', Object.assign({ id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn ơi.' }, extra || {}), h);

console.log('Pha 16 — kiểm thử độc lập (máy chủ):');

/* ---------------- A. Luật chặn câu ---------------- */
t('M-A1 đề Luyện tập SAU_HAN: đang mở thì chặn; quá giờ đóng thì hỏi được ngay (không cần thầy bấm Đóng)', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam({ hien: 'SAU_HAN', ketThuc: fmt(w.now() + 2 * HOUR) });
  w.lam(e, w.a);
  assert.match(ok(w.call('hoiDapSoan', { key: keyOf(e, 1) })).chan, /chưa công bố lời giải/);
  assert.match(err(H(w, e, 1)), /chưa công bố/);
  w.g._tua(2 * HOUR + MIN); clearCache(w.g);
  const so = ok(w.call('hoiDapSoan', { key: keyOf(e, 1) }));
  assert.ok(!so.chan, 'vẫn chặn sau hạn: ' + so.chan);
  const v = ok(H(w, e, 1));
  assert.match(v.loiGiai, /Lời giải thử 1/);
  // đề KHONG (không bao giờ công bố) đã đóng: vẫn chặn mãi
  const e2 = w.makeExam({ hien: 'KHONG', ketThuc: fmt(w.now() + HOUR), tieuDe: 'Không công bố' });
  w.lam(e2, w.a);
  w.g._tua(2 * HOUR); clearCache(w.g);
  assert.match(ok(w.call('hoiDapSoan', { key: keyOf(e2, 1) })).chan, /chưa công bố/);
  // đề Kiểm tra: đúng phút đóng thì hết chặn
  const kt = w.makeExam({ loai: 'KIEM_TRA', ketThuc: fmt(w.now() + 30 * MIN), tieuDe: 'KT ranh' });
  w.lam(kt, w.a);
  assert.match(ok(w.call('hoiDapSoan', { key: keyOf(kt, 1) })).chan, /Đề còn mở tới/);
  w.g._tua(30 * MIN); clearCache(w.g);
  assert.ok(!ok(w.call('hoiDapSoan', { key: keyOf(kt, 1) })).chan);
});

t('M-A2 câu hỏi đang có lời giảng, rồi thầy mở lại đề Kiểm tra chứa câu đó: bạn không xem được nội dung, không giảng, không tải ảnh', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'KIEM_TRA', ketThuc: fmt(w.now() + 20 * MIN) });
  w.lam(e, w.a);
  w.g._tua(30 * MIN); clearCache(w.g);
  const q = ok(H(w, e, 1, null, { anh: jpg(900) }));
  ok(G(w, q.id, b));
  // thầy gia hạn đề (mở lại tới mai)
  w.gv('adminGetExam', { examId: e });
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'MO', ketThuc: fmt(w.now() + DAY) }), questions: ex.questions }));
  clearCache(w.g);
  const v = ok(w.call('hoiDapXem', { id: q.id }, b));
  assert.ok(v.khoa && !v.noiDung && !v.dapAn && !v.giang, 'lộ nội dung đề đang mở');
  assert.match(err(G(w, q.id, b)), /đề đang mở/);
  assert.match(err(w.call('hoiDapAnh', { id: q.id }, b)), /đề đang mở/);
  const ds = ok(w.call('hoiDapNhom', {}, b)).ds;
  assert.strictEqual(ds[0].dau, '', 'đầu câu hỏi hiện trong danh sách khi đề mở lại');
});

t('M-A3 đề bị xóa sau khi hỏi: thẻ Nhóm, trang câu hỏi, giảng, Hiểu rồi không vỡ', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a);
  const q = ok(H(w, e, 1));
  const gg = ok(G(w, q.id, b));
  ok(w.gv('adminDeleteExam', { examId: e }));
  clearCache(w.g);
  const ds = ok(w.call('hoiDapNhom', {}, b));
  assert.strictEqual(ds.ds.length, 1);
  const v = ok(w.call('hoiDapXem', { id: q.id }, b));
  if (!v.cauGo) note('K-NHE-XOA', 'đề đã xóa nhưng trang câu hỏi không báo "câu đã bị gỡ" (cauGo=' + v.cauGo + ', noiDung=' + JSON.stringify(v.noiDung) + ')');
  ok(w.call('hoiDapHieu', { id: gg.giang[0].id }));
  assert.strictEqual(w.gx(b.id), 10);
  ok(w.call('notebook'));
  ok(w.gv('adminHoiDapXem', { id: q.id }));
});

t('M-A4 câu bị gỡ khỏi đề (thầy sửa đề bỏ câu 6): Sổ tay xám "đã bị gỡ", không hỏi được; câu hỏi cũ vẫn đọc được', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam();
  w.lam(e, w.a, [5, 6]);
  const q = ok(H(w, e, 6));
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: ex.exam, questions: ex.questions.slice(0, 5) }));
  clearCache(w.g);
  const nb = ok(w.call('notebook'));
  const it = (nb.items || []).find((x) => x.key === keyOf(e, 6));
  if (it) {
    const so = ok(w.call('hoiDapSoan', { key: keyOf(e, 6) }));
    if (!so.chan && !so.trung) note('K-GO', 'câu đã gỡ khỏi đề vẫn soạn câu hỏi được: ' + JSON.stringify(so).slice(0, 120));
  }
  const v = ok(w.call('hoiDapXem', { id: q.id }));
  assert.ok(v.hoi && v.hoi.noiDung);
});

/* ---------------- B. Nhóm thay đổi ---------------- */
t('M-B1 học sinh bị khóa: người giảng bị khóa không nhận XP; người hỏi bị khóa → nhóm 2 bạn còn 1, không ai vỡ trang', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2]);
  const q = ok(H(w, e, 1));
  const gb = ok(G(w, q.id, b)).giang[0].id;
  const st = w.g.findStudent_(b.id);
  ok(w.gv('adminSaveStudent', { student: { id: b.id, hoTen: st.hoTen, lop: st.lop, ngaySinh: st.ngaySinh, trangThai: 'KHOA' } }));
  clearCache(w.g);
  assert.ok(!w.call('hoiDapNhom', {}, b).ok, 'em bị khóa vẫn gọi được');
  const v = ok(w.call('hoiDapHieu', { id: gb }));
  assert.strictEqual(w.gx(b.id), 0);
  assert.ok(v.giang[0].tu.ten && v.giang[0].tu.ten !== 'Bạn cũ', 'tên em bị khóa: ' + v.giang[0].tu.ten);
  // c giảng lời khác: Hiểu rồi lần 2 trong cùng câu hỏi không có XP (thưởng đã dùng cho lời của b)
  const gc = ok(G(w, q.id, c)).giang.find((x) => x.toi).id;
  ok(w.call('hoiDapHieu', { id: gc }));
  if (w.gx(c.id) === 0) note('K-KHOA', 'lời giảng đầu của bạn bị khóa "ăn" mất suất XP của câu hỏi: bạn giảng sau (đang học) bấm Hiểu rồi không được XP, mà bạn bị khóa cũng không nhận');
  // người hỏi bị khóa
  const sa = w.g.findStudent_('HS0001');
  ok(w.gv('adminSaveStudent', { student: { id: 'HS0001', hoTen: sa.hoTen, lop: sa.lop, ngaySinh: sa.ngaySinh, trangThai: 'KHOA' } }));
  clearCache(w.g);
  const vc = ok(w.call('hoiDapNhom', {}, c));
  assert.strictEqual(vc.n, 1);
  ok(w.gv('adminHoiDapList', { loc: 'tat_ca' }));
});

t('M-B2 nhóm giải tán (thầy xóa nhóm): bạn mất quyền xem; thầy thấy "(nhóm đã giải tán)"; người hỏi sang nhóm mới vẫn hỏi được', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const ids = [];
  [1, 2, 3].forEach((s) => ids.push(ok(H(w, e, s)).id));
  w.toVN(9, 0);
  [4, 5].forEach((s) => ids.push(ok(H(w, e, s)).id));
  ok(w.gv('adminNhomXoa', { id: n.gid }));
  clearCache(w.g);
  assert.match(err(w.call('hoiDapXem', { id: ids[0] }, b)), /nhóm em/);
  const gv = ok(w.gv('adminHoiDapList', { loc: 'tat_ca' }));
  assert.ok(gv.ds.every((x) => /giải tán/.test(x.nhom.ten)));
  ok(w.gv('adminHoiDapGiang', { id: ids[0], noiDung: 'Thầy vẫn giảng được câu của nhóm cũ.' }));
  // a vào nhóm mới với 1 bạn khác
  const c = w.hs();
  ok(w.gv('adminNhomLuu', { ten: 'Lượng tử', lop: '12A1', ids: ['HS0001', c.id] }));
  clearCache(w.g);
  w.lam(e, c, [6]);
  const r = H(w, e, 6);
  if (!r.ok) note('K-MO-KET', 'nhóm cũ bị giải tán, 5 câu hỏi cũ vẫn tính "đang mở" — em sang nhóm mới không hỏi được trong 14 ngày, cũng không tự đóng được (lỗi: ' + r.error + ')');
  const dong = w.call('hoiDapDong', { id: ids[0] });
  if (!dong.ok) note('K-MO-KET', 'em không đóng được câu hỏi ở nhóm cũ: ' + dong.error);
});

t('M-B3 rời nhóm rồi vào nhóm khác: mất quyền nhóm cũ, lời giảng cũ giữ tên; hỏi lại câu đó ở nhóm mới được', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam();
  w.lam(e, w.a); w.lam(e, b);
  const q = ok(H(w, e, 1));
  ok(G(w, q.id, b));
  // b sang nhóm mới (thầy xếp) với d
  const d = w.hs();
  ok(w.gv('adminNhomLuu', { ten: 'Lượng tử', lop: '12A1', ids: [b.id, d.id] }));
  clearCache(w.g);
  assert.match(err(w.call('hoiDapXem', { id: q.id }, b)), /nhóm em/);
  assert.match(err(G(w, q.id, b)), /nhóm em/);
  const vc = ok(w.call('hoiDapXem', { id: q.id }, c));
  assert.ok(/\S/.test(vc.giang[0].tu.ten) && vc.giang[0].tu.ten !== 'Bạn cũ', vc.giang[0].tu.ten);
  // b hỏi câu 1 ở nhóm mới: không bị coi là trùng với câu hỏi nhóm cũ
  const so = ok(w.call('hoiDapSoan', { key: keyOf(e, 1) }, b));
  assert.ok(!so.trung, 'trùng với nhóm cũ');
  const v = ok(H(w, e, 1, b));
  assert.ok(v.id && v.id !== q.id);
  // a (nhóm cũ) Hiểu rồi lời giảng của b (đã rời) → b vẫn được XP? (đặc tả: "lời giảng vẫn ở lại nhóm cũ")
  ok(w.call('hoiDapHieu', { id: vc.giang[0].id }));
  console.log('    (thông tin) b đã rời nhóm vẫn nhận XP giảng: ' + w.gx(b.id));
});

/* ---------------- C. Giới hạn, thời gian ---------------- */
t('M-C1 tự đóng 14 ngày đúng ranh: 14 ngày − 1 phút còn MO, +1 phút thì DONG; lời giảng ngày 10 gia hạn', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2]);
  const q1 = ok(H(w, e, 1)), q2 = ok(H(w, e, 2));
  w.g._tua(10 * DAY); clearCache(w.g);
  ok(G(w, q2.id, b));
  w.g._tua(4 * DAY - 2 * MIN); clearCache(w.g);
  const st = (id) => ok(w.call('hoiDapXem', { id })).trangThai;
  assert.strictEqual(st(q1.id), 'MO');
  w.g._tua(3 * MIN); clearCache(w.g);
  assert.strictEqual(st(q1.id), 'DONG');
  assert.strictEqual(st(q2.id), 'MO');
  assert.match(err(G(w, q1.id, b)), /đã đóng/);
  // theo dõi / báo cáo có gia hạn không? (đặc tả: "không có hoạt động")
  const q3 = ok(H(w, e, 1 + 0, null, {})); // câu 1 đã đóng → hỏi lại được câu mới
  assert.ok(q3.id !== q1.id);
});

t('M-C2 3 câu/ngày theo ngày giờ VN: 23:58 hỏi câu 3, 00:01 hỏi được câu 4; 06:59 (UTC hôm trước) vẫn tính cùng ngày VN', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  w.toVN(23, 50);
  ok(H(w, e, 1)); ok(H(w, e, 2));
  w.g._tua(8 * MIN); // 23:58
  ok(H(w, e, 3));
  assert.match(err(H(w, e, 4)), /đã hỏi 3 câu/);
  w.g._tua(3 * MIN); // 00:01 VN
  ok(H(w, e, 4));
  assert.strictEqual(ok(w.call('hoiDapSoan', { key: keyOf(e, 5) })).conHoi, 2);
  ok(H(w, e, 5));
  w.g._tua(6 * HOUR + 58 * MIN); // 06:59 VN = 23:59 UTC hôm trước
  assert.match(err(H(w, e, 6)), /5 câu hỏi chưa xong|đã hỏi 3 câu/);
  // đóng bớt 1 câu rồi thử: còn 1 lượt hôm nay
  const ds = ok(w.call('hoiDapNhom')).ds;
  ok(w.call('hoiDapDong', { id: ds.find((x) => x.cau.stt === 1).id }));
  ok(H(w, e, 6));
  w.g._tua(2 * MIN); // 07:01 VN = 00:01 UTC
  ok(w.call('hoiDapDong', { id: ds.find((x) => x.cau.stt === 2).id }));
  assert.match(err(H(w, e, 1)), /đã hỏi 3 câu/, 'qua nửa đêm UTC lại được hỏi thêm');
});

t('M-C3 câu hỏi bị thầy xóa không tính vào 5 câu đang mở; câu bị thầy ẩn vẫn tính', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const ids = [ok(H(w, e, 1)).id, ok(H(w, e, 2)).id, ok(H(w, e, 3)).id];
  w.toVN(9);
  ids.push(ok(H(w, e, 4)).id, ok(H(w, e, 5)).id);
  assert.match(err(H(w, e, 6)), /5 câu/);
  ok(w.gv('adminHoiDapAn', { id: ids[0], an: 'XOA' }));
  ok(H(w, e, 6));
});

/* ---------------- D. Ảnh ---------------- */
t('M-D1 ảnh base64: rỗng / chỉ tiền tố data: / hỏng / PNG / đúng 800 KB / 800 KB + 1 byte', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const q = ok(H(w, e, 1, null, { anh: '' }));
  assert.ok(!q.hoi.coAnh);
  const q2 = ok(H(w, e, 2, null, { anh: '   ' }));
  assert.ok(!q2.hoi.coAnh);
  // giảng: chỉ tiền tố data: + chữ ngắn → phải bị từ chối như lời ngắn không ảnh
  const r = G(w, q.id, b, { noiDung: 'ok', anh: 'data:image/jpeg;base64,' });
  if (r.ok) {
    const last = r.data.giang[r.data.giang.length - 1];
    note('K-ANH-RONG', 'lời giảng "ok" + ảnh rỗng "data:image/jpeg;base64," được nhận (coAnh=' + last.coAnh + ', noiDung="' + last.noiDung + '") — lách luật "có ảnh hoặc ≥ 20 ký tự", và có thể lấy XP');
  }
  const r2 = G(w, q.id, b, { noiDung: '', anh: 'data:image/jpeg;base64,' });
  if (r2.ok) note('K-ANH-RONG', 'lời giảng hoàn toàn trống (không chữ, ảnh rỗng) được nhận');
  const hong = G(w, q.id, b, { noiDung: '', anh: '!!!!@@@@' });
  assert.ok(!hong.ok);
  if (!/đọc được|hỏng|JPEG/.test(hong.error)) note('K-ANH-HONG', 'ảnh base64 hỏng báo sai lý do: "' + hong.error + '"');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]).toString('base64');
  assert.match(err(G(w, q.id, b, { anh: png })), /JPEG/);
  ok(G(w, q.id, b, { noiDung: '', anh: 'data:image/png;base64,' + jpg(1000) })); // tiền tố ghi png nhưng ruột JPEG: nhận
  ok(G(w, q.id, b, { noiDung: '', anh: jpg(800 * 1024) }));
  assert.match(err(G(w, q.id, b, { noiDung: '', anh: jpg(800 * 1024 + 1) })), /quá lớn/);
  // base64 dạng web-safe / có xuống dòng (một số trình duyệt cũ)
  const wrap = jpg(3000).replace(/(.{76})/g, '$1\n');
  const rw = G(w, q.id, b, { noiDung: '', anh: wrap });
  if (!rw.ok) note('K-ANH-HONG', 'base64 có xuống dòng bị từ chối: ' + rw.error);
  // số file trên Drive = số lời có ảnh (lỗi thì không để lại file rác)
  const files = Object.values(w.g._drive.files).filter((f) => /^hd-/.test(f.name) && !f.trashed);
  const coAnh = w.table('HoiDap').filter((x) => x['Ảnh (mã file)']).length;
  assert.strictEqual(files.length, coAnh, 'file rác trên Drive: ' + files.length + ' file, ' + coAnh + ' lời có ảnh');
});

t('M-D2 ảnh của lời bị báo cáo / câu hỏi bị ẩn: bạn không tải được; thầy tải được; người ngoài nhóm đoán mã cũng không', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a);
  const q = ok(H(w, e, 1, null, { anh: jpg(2000) }));
  ok(w.call('hoiDapBaoCao', { id: q.id }, b));
  assert.match(err(w.call('hoiDapAnh', { id: q.id }, b)), /ẩn/);
  const self = w.call('hoiDapAnh', { id: q.id });
  if (self.ok) note('K-AN-TU', 'người hỏi vẫn tải được ảnh câu hỏi của mình khi đang bị báo cáo (chấp nhận được, chỉ ghi lại)');
  assert.strictEqual(ok(w.gv('hoiDapAnh', { id: q.id })).mime, 'image/jpeg');
  const ngoai = w.hs();
  assert.ok(!w.call('hoiDapAnh', { id: q.id }, ngoai).ok);
  assert.ok(!w.call('hoiDapAnh', { id: 'H' + 'khongco' }, ngoai).ok);
});

/* ---------------- E. Độ dài, lọc chữ ---------------- */
t('M-E1 độ dài đúng ranh: hỏi 9/10/600/601, giảng 19/20/1500/1501 (khoảng trắng đầu cuối không tính)', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const s = (k) => 'á'.repeat(k);
  assert.match(err(H(w, e, 1, null, { noiDung: s(9) })), /ít nhất 10/);
  assert.match(err(H(w, e, 1, null, { noiDung: '   ' + s(9) + '    ' })), /ít nhất 10/);
  const q = ok(H(w, e, 1, null, { noiDung: s(10) }));
  assert.match(err(H(w, e, 2, null, { noiDung: s(601) })), /tối đa 600/);
  ok(H(w, e, 2, null, { noiDung: s(600) }));
  assert.match(err(G(w, q.id, b, { noiDung: s(19) })), /ít nhất 20/);
  ok(G(w, q.id, b, { noiDung: s(20) }));
  ok(G(w, q.id, b, { noiDung: s(1500) }));
  assert.match(err(G(w, q.id, b, { noiDung: s(1501) })), /tối đa 1500|1 500/);
  // chữ tổ hợp (NFD, gõ trên một số máy Mac/iPhone): 10 chữ cái "á" = 20 đơn vị
  const nfd = 'a\u0301'.repeat(300); // 300 chữ nhìn thấy
  const r = H(w, e, 3, null, { noiDung: nfd + 'x' });
  if (!r.ok) note('K-NFD', 'câu hỏi 301 chữ cái gõ dạng tổ hợp (NFD) bị báo "tối đa 600 ký tự": ' + r.error);
  // emoji
  const r2 = H(w, e, 4, null, { noiDung: '🙋'.repeat(5) });
  if (r2.ok) note('K-EMOJI', '5 emoji (🙋×5) được tính đủ 10 ký tự → gửi được câu hỏi không có chữ');
  w.toVN(9);
  const r3 = H(w, e, 5, null, { noiDung: '..........' });
  if (r3.ok) note('K-EMOJI', 'câu hỏi chỉ gồm 10 dấu chấm vẫn gửi được');
});

t('M-E2 từ cấm có dấu / không dấu / hoa / viết liền / thầy thêm từ (có dấu, không dấu)', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a);
  const q = ok(H(w, e, 1));
  const thu = (s) => G(w, q.id, b, { noiDung: s + ' — lời giảng đủ dài cho bạn' });
  const phai = ['đéo hiểu à', 'ĐÉO hiểu à', 'Đéo hiểu à', 'đ.m bạn', 'vãi lồn thật', 'đồ ngu', 'thằng ngu'];
  phai.forEach((s) => { const r = thu(s); if (r.ok) note('K-TU-CAM', '"' + s + '" lọt bộ lọc'); });
  const lot = ['deo hieu a', 'vai lon that', 'd m ban', 'đéohiểu à', 'đ3o hiểu'];
  const lotDs = lot.filter((s) => thu(s).ok);
  if (lotDs.length) note('K-TU-CAM-KD', 'từ tục gõ không dấu / viết liền / thay số lọt: ' + lotDs.map((x) => '"' + x + '"').join(', ') + ' (đặc tả có chủ ý không so bản bỏ dấu để khỏi chặn "lon" = lớn)');
  const duoc = ['con chó chạy', 'ngủ một giấc', 'vật lý lớp 12', 'Cl và dm', 'vãi cả nước ra', 'ngu ngơ'];
  duoc.forEach((s) => { const r = thu(s); if (!r.ok) note('K-CHAN-NHAM', '"' + s + '" bị chặn nhầm: ' + r.error); });
  w.set({ HOI_DAP_TU_CAM: 'khốn, xyz ab' });
  assert.ok(!thu('đồ khốn').ok, 'từ thầy thêm (có dấu) không chặn');
  assert.ok(!thu('đồ KHỐN').ok, 'từ thầy thêm viết hoa không chặn');
  if (thu('đồ khon').ok) note('K-TU-CAM-KD', 'thầy thêm "khốn" (có dấu), em gõ "khon" (không dấu) vẫn gửi được');
  assert.ok(!thu('cái xyz ab gì').ok, 'cụm 2 chữ thầy thêm không chặn');
  w.set({ HOI_DAP_TU_CAM: 'khon' });
  if (thu('đồ khốn').ok) note('K-TU-CAM-KD', 'thầy thêm "khon" (không dấu), em gõ "khốn" vẫn gửi được');
  // số điện thoại có dấu chấm, link không có http/www
  const sdt = ['0912.345.678', '0912 345 678', '+84 912 345 678', 'không chín một hai ba bốn năm sáu bảy tám'];
  sdt.forEach((s) => { const r = thu('gọi ' + s); if (r.ok) note('K-SDT', 'số điện thoại "' + s + '" lọt'); });
  const link = ['facebook.com/abc', 'zalo.me/0912', 'bit.ly/xyz'];
  link.forEach((s) => { const r = thu('vào ' + s); if (r.ok) note('K-LINK', 'đường link "' + s + '" lọt (chỉ chặn http/www)'); });
  // công thức có dãy số dài hợp lệ: 6,02.10^23 hay 3.10^8 không bị chặn
  ['$N_A = 6{,}022140857.10^{23}$', 'c = 299792458 m/s'].forEach((s) => { const r = thu(s); if (!r.ok) note('K-CHAN-NHAM', 'hằng số "' + s + '" bị chặn như số điện thoại: ' + r.error); });
});

/* ---------------- F. Phòng học chung ---------------- */
function phongWorld(k) {
  const w = world();
  const n = nhom(w, k - 1);
  const e = w.makeExam();
  [w.a].concat(n.ban).forEach((h) => w.lam(e, h, [1, 2]));
  const ex = ok(w.gv('adminGetExam', { examId: e }));
  ok(w.gv('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions }));
  clearCache(w.g);
  return { w, n, e, all: [w.a].concat(n.ban) };
}
function lamPhong(w, pid, h, sau) {
  const s = ok(w.call('phongBatDau', { id: pid }, h));
  const ans = {};
  s.questions.forEach((q) => { const st = +/Câu thử (\d)/.exec(q.noiDung)[1]; ans[q.stt] = w.qs[st - 1].dapAn; });
  w.g._tua(sau == null ? 5 * MIN : sau); // 1.17.2: ≥ 1/3 thời gian làm mới tính thưởng đề chung
  return w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h);
}

t('M-F1 phòng hẹn đúng 23:45: hẹn được, 23:44 chờ, 23:50 làm được, 00:00 hôm sau đã đóng', () => {
  const { w, all } = phongWorld(3);
  w.toVN(20, 0);
  const vn2345 = w.now() + (3 * 60 + 45) * MIN;
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: vn2345 }));
  assert.strictEqual(v.cur.het, '23:59');
  w.toVN(23, 44);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, all[1])), /mở lúc/);
  w.toVN(23, 50);
  const r = lamPhong(w, v.cur.id, all[1], 2 * MIN);
  assert.ok(r.ok, r.error);
  w.toVN(0, 0);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, all[2])), /đã đóng/);
  // hẹn 23:45 khi đang 23:31 (đúng 14 phút sau) — đặc tả "từ 15 phút sau"
  w.toVN(23, 30);
  const g2 = w.now() + 15 * MIN;
  ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: g2 }));
});

t('M-F2 nộp đề chung sau 23:59: bắt đầu 23:57, nộp 00:05 — có tính vào thưởng "trong giờ mở" không', () => {
  const { w, all } = phongWorld(2);
  w.toVN(20, 0);
  // làm tròn về mốc 15 phút: đồng hồ vẫn chạy vài mili giây giữa toVN và lệnh hẹn
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.round((w.now() + 3 * HOUR + 45 * MIN) / (15 * MIN)) * 15 * MIN }));
  w.toVN(23, 50);
  ok(lamPhong(w, v.cur.id, all[0], 2 * MIN));
  w.toVN(23, 57);
  const r = lamPhong(w, v.cur.id, all[1], 8 * MIN); // 00:05
  assert.ok(r.ok, r.error);
  if (r.data.phong && r.data.phong.xp) note('K-NOP-MUON', 'bài đề chung nộp lúc 00:05 (sau 23:59) vẫn được tính "cùng làm xong" và +' + r.data.phong.xp + ' XP (đặc tả Q5: nộp trong giờ mở)');
  // bắt đầu 23:58, giữ token tới 03:00 sáng
  const { w: w2, all: all2 } = phongWorld(2);
  w2.toVN(20, 0);
  const v2 = ok(w2.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.round((w2.now() + 3 * HOUR + 45 * MIN) / (15 * MIN)) * 15 * MIN }));
  w2.toVN(23, 50);
  ok(lamPhong(w2, v2.cur.id, all2[0], MIN));
  w2.toVN(23, 58);
  const r2 = lamPhong(w2, v2.cur.id, all2[1], 3 * HOUR);
  if (r2.ok) note('K-NOP-MUON', 'bắt đầu đề chung 23:58, nộp 3 giờ sau vẫn được nhận' + (r2.data.phong && r2.data.phong.xp ? ' và được +' + r2.data.phong.xp + ' XP' : '') + ' (ghi chú "' + (w2.table('KetQuaLuyenTap').slice(-1)[0]['Ghi chú'] || '') + '")');
});

t('M-F3 nhóm 4 bạn: 1 bạn nộp → không thưởng; bạn thứ 2 nộp → cả 2 +10 đúng một lần; bạn 3, 4 nộp sau cũng +10', () => {
  const { w, all } = phongWorld(4);
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + 20 * MIN) / M15) * M15 }));
  w.g._tua(30 * MIN); clearCache(w.g);
  const r1 = ok(lamPhong(w, v.cur.id, all[0]));
  assert.strictEqual(r1.phong.xp, 0); assert.strictEqual(r1.phong.canThem, 1);
  ok(w.call('hoiDapNhom'));
  assert.strictEqual(w.log('HS0001', 'PHONG').length, 0, '1/4 bạn đã thưởng');
  const r2 = ok(lamPhong(w, v.cur.id, all[1]));
  assert.strictEqual(r2.phong.xp, 10);
  ok(w.call('hoiDapNhom')); ok(w.call('xpMe')); ok(w.call('hoiDapNhom'));
  assert.strictEqual(w.log('HS0001', 'PHONG').length, 1);
  const r3 = ok(lamPhong(w, v.cur.id, all[2]));
  assert.strictEqual(r3.phong.xp, 10);
  const r4 = ok(lamPhong(w, v.cur.id, all[3]));
  assert.strictEqual(r4.phong.xp, 10);
  all.forEach((h) => { ok(w.call('hoiDapNhom', {}, h)); assert.strictEqual(w.log(h.id, 'PHONG').length, 1, h.id); });
  // mỗi em 1 lượt
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, all[3])), /đã nộp/);
  // nhóm 3 bạn: 2 nộp là đủ (ceil(3/2) = 2)
  const p3 = phongWorld(3);
  const v3 = ok(p3.w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((p3.w.now() + 20 * MIN) / M15) * M15 }));
  p3.w.g._tua(30 * MIN); clearCache(p3.w.g);
  ok(lamPhong(p3.w, v3.cur.id, p3.all[0]));
  assert.strictEqual(ok(lamPhong(p3.w, v3.cur.id, p3.all[1])).phong.xp, 10);
});

t('M-F4 người ngoài nhóm / bạn mới vào sau: gọi phòng bằng mã', () => {
  const { w, all } = phongWorld(2);
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + 20 * MIN) / M15) * M15 }));
  const ngoai = w.hs();
  ok(w.call('nhomTao', { ten: 'Lượng tử' }, ngoai));
  w.g._tua(30 * MIN); clearCache(w.g);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, ngoai)), /nhóm em/);
  assert.match(err(w.call('phongNhanLoi', { id: v.cur.id }, ngoai)), /nhóm em/);
  assert.match(err(w.call('phongSoSanh', { id: v.cur.id }, ngoai)), /nhóm em/);
  void all;
});

/* ---------------- G. Cài đặt đổi giữa chừng ---------------- */
t('M-G1 thầy đổi HOI_DAP_XP = 0: Hiểu rồi không có XP và không "ăn" suất thưởng; trả về 10 thì lời sau được XP', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam();
  w.lam(e, w.a);
  const q = ok(H(w, e, 1));
  const gb = ok(G(w, q.id, b)).giang[0].id;
  w.set({ HOI_DAP_XP: '0' });
  const v = ok(w.call('hoiDapHieu', { id: gb }));
  assert.strictEqual(w.gx(b.id), 0);
  assert.ok(!v.giang[0].duocXp);
  const me = ok(w.call('xpMe', {}, b));
  const ev = me.hoiDap && me.hoiDap.ds.find((x) => x.loai === 'HIEU');
  assert.ok(ev && !/XP/.test(ev.text), 'thông báo vẫn ghi XP khi XP = 0: ' + (ev && ev.text));
  w.set({ HOI_DAP_XP: '10' });
  const gc = ok(G(w, q.id, c)).giang.find((x) => x.toi).id;
  ok(w.call('hoiDapHieu', { id: gc }));
  console.log('    (thông tin) sau khi trả XP về 10, lời giảng thứ hai được XP: ' + w.gx(c.id));
  // HOI_DAP_XP_NGAY = 0: thầy muốn tắt XP giảng
  w.set({ HOI_DAP_XP_NGAY: '0' });
  w.toVN(9);
  const e2 = w.makeExam({ tieuDe: 'Đề 2' });
  w.lam(e2, w.a, [1, 2, 3]);
  [1, 2, 3].forEach((s) => { const qq = ok(H(w, e2, s)); ok(w.call('hoiDapHieu', { id: ok(G(w, qq.id, b)).giang[0].id })); });
  if (w.gx(b.id) > 0) note('K-XP-NGAY-0', 'HOI_DAP_XP_NGAY = 0 (thầy muốn không cho XP giảng) nhưng b vẫn nhận ' + w.gx(b.id) + ' XP — trần 0 bị hiểu thành "không giới hạn"');
});

t('M-G2 HOI_DAP_XP lớn hơn trần ngày (50 > 30) hoặc không chia hết (7, trần 30)', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  w.set({ HOI_DAP_XP: '50', HOI_DAP_XP_NGAY: '30' });
  [1, 2, 3].forEach((s) => { const qq = ok(H(w, e, s)); ok(w.call('hoiDapHieu', { id: ok(G(w, qq.id, b)).giang[0].id })); });
  if (w.gx(b.id) > 30) note('K-XP-TRAN', 'HOI_DAP_XP = 50, HOI_DAP_XP_NGAY = 30: b nhận ' + w.gx(b.id) + ' XP giảng trong một ngày (vượt trần 30; Math.floor(30/50) = 0 bị hiểu là không giới hạn)');
  w.toVN(9);
  w.set({ HOI_DAP_XP: '7', HOI_DAP_XP_NGAY: '30' });
  const truoc = w.gx(b.id);
  [4, 5, 6].forEach((s) => { const qq = ok(H(w, e, s)); ok(w.call('hoiDapHieu', { id: ok(G(w, qq.id, b)).giang[0].id })); });
  assert.ok(w.gx(b.id) - truoc <= 30);
});

t('M-G3 đã chạm trần 30 XP/ngày: lời thứ 4 được Hiểu rồi — thông báo / nhãn có ghi "+10 XP" sai không', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam();
  w.lam(e, w.a, [1, 2, 3, 4]);
  const ids = [];
  [1, 2, 3].forEach((s) => { const qq = ok(H(w, e, s)); ok(w.call('hoiDapHieu', { id: ok(G(w, qq.id, b)).giang[0].id })); });
  ok(w.call('hoiDapDaXem', {}, b));
  w.g._tua(MIN);
  // câu 4 hỏi hôm nay: đã hỏi 3 → hỏi mai lúc 0:30, giảng + hiểu cùng ngày mới → reset; thay vào đó dùng theo dõi trên câu cũ? → giảng thêm câu 1 không được XP (đã thưởng)
  // Dùng ngày mới nhưng b đã giảng 3 lần lúc 23:xx? Đơn giản: hạ trần xuống 30 sau khi đã có 30 rồi giảng tiếp ở câu 4 (ngày mai, trước đó dồn 30).
  w.toVN(8);
  const q4 = ok(H(w, e, 4));
  w.set({ HOI_DAP_XP_NGAY: '10' });
  const e2 = w.makeExam({ tieuDe: 'Đề 2' }); w.lam(e2, w.a, [1]);
  const q5 = ok(H(w, e2, 1));
  ok(w.call('hoiDapHieu', { id: ok(G(w, q5.id, b)).giang[0].id })); // dùng hết trần 10 hôm nay
  ok(w.call('hoiDapDaXem', {}, b)); w.g._tua(MIN);
  const v = ok(w.call('hoiDapHieu', { id: ok(G(w, q4.id, b)).giang[0].id }));
  ids.push(q4.id);
  const lb = v.giang[0];
  const thuc = w.log(b.id, 'GIANG').filter((r) => String(r['Nguồn'] || '').includes(q4.id)).reduce((s, r) => s + (+r.XP), 0);
  const me = ok(w.call('xpMe', {}, b));
  const ev = me.hoiDap && me.hoiDap.ds.find((x) => x.loai === 'HIEU');
  if (thuc === 0 && ((ev && /\+\d+ XP/.test(ev.text)) || lb.duocXp)) note('K-XP-BAO-SAI', 'đã chạm trần XP giảng trong ngày (thực nhận 0 XP) nhưng thông báo trang chủ ghi "' + (ev && ev.text) + '", nhãn duocXp=' + lb.duocXp + ' (giao diện hiện "Đã hiểu · em +10 XP")');
});

t('M-G4 CHO_NHOM = KHONG giữa chừng: phòng đang mở, bài đang làm dở, câu hỏi đang mở; bật lại thì còn nguyên', () => {
  const { w, all } = phongWorld(2);
  const q = ok(w.call('hoiDapSoan', { key: keyOf(w.table('DeThi').slice(-1)[0]['Mã đề'], 1) }));
  void q;
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + 20 * MIN) / M15) * M15 }));
  w.g._tua(30 * MIN); clearCache(w.g);
  const s = ok(w.call('phongBatDau', { id: v.cur.id }));
  w.set({ CHO_NHOM: 'KHONG' });
  const ans = {}; s.questions.forEach((qq) => { const st = +/Câu thử (\d)/.exec(qq.noiDung)[1]; ans[qq.stt] = w.qs[st - 1].dapAn; });
  w.g._tua(3 * MIN);
  const r = w.call('submitExam', { attemptToken: s.attemptToken, answers: ans });
  assert.ok(r.ok, 'bài đang làm dở bị mất khi thầy tắt Nhóm: ' + r.error);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, all[1])), /tắt/);
  assert.ok(!ok(w.call('xpMe', {}, all[1])).hoiDap);
  assert.ok(!ok(w.call('notebook')).hoiDap);
  assert.ok(!w.call('hoiDapDaXem', {}).ok);
  ok(w.gv('adminHoiDapList', { loc: 'tat_ca' }));
  w.set({ CHO_NHOM: 'CO' });
  clearCache(w.g);
  const lam2 = lamPhong(w, v.cur.id, all[1]);
  assert.ok(lam2.ok);
  assert.strictEqual(lam2.data.phong.soNop, 2);
});

t('M-G5 CHO_PHONG_HOC = KHONG: phòng đang chờ "coi như hủy" (đặc tả §9); bật lại thì sao', () => {
  const { w, all } = phongWorld(2);
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + 60 * MIN) / M15) * M15 }));
  w.set({ CHO_PHONG_HOC: 'KHONG' });
  const me = ok(w.call('xpMe', {}, all[1]));
  assert.ok(!(me.hoiDap && me.hoiDap.ds.some((x) => x.loai === 'HEN')), 'tắt phòng vẫn báo lời hẹn');
  w.set({ CHO_PHONG_HOC: 'CO' });
  const nh = ok(w.call('hoiDapNhom', {}, all[1]));
  if (nh.phongView.cur && nh.phongView.cur.id === v.cur.id) note('K-PHONG-TAT', 'tắt rồi bật lại CHO_PHONG_HOC: phòng đang chờ trước đó sống lại (đặc tả §9 ghi "phòng đang chờ coi như hủy")');
});

/* ---------------- H. Tốc độ: nộp bài thường ---------------- */
t('M-H1 nộp bài thường (đề Luyện tập, nhóm có câu hỏi mở): số lần đọc/ghi Sheet như khi tắt Pha 16', () => {
  const run = (bat) => {
    const w = world();
    const n = nhom(w, 2);
    w.set({ CHO_HOI_DAP: bat ? 'CO' : 'KHONG', CHO_PHONG_HOC: bat ? 'CO' : 'KHONG' });
    const e = w.makeExam();
    w.lam(e, n.ban[0], [1]);
    w.lam(e, w.a, [1, 2]);
    if (bat) ok(H(w, e, 1));
    const s = ok(w.call('startExam', { examId: e, mucTieu: '' }));
    const ans = {}; s.questions.forEach((q) => { ans[q.stt] = w.qs[q.stt - 1].dapAn; });
    w.g._tua(12 * MIN); clearCache(w.g);
    w.g._resetStats();
    ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
    const st = w.g._stats;
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    return { reads: Object.assign({}, st.reads), writes: Object.assign({}, st.writes), r: sum(st.reads), wr: sum(st.writes), ranges: sum(st.ranges || {}) };
  };
  const tat = run(false), bat = run(true);
  console.log('    (thông tin) nộp đề — tắt: đọc ' + tat.r + ', ghi ' + tat.wr + ' | bật: đọc ' + bat.r + ', ghi ' + bat.wr);
  assert.ok(!bat.reads.HoiDap && !bat.reads.NhomPhong, JSON.stringify(bat.reads));
  assert.strictEqual(bat.wr, tat.wr, 'ghi: ' + JSON.stringify(tat.writes) + ' / ' + JSON.stringify(bat.writes));
  if (bat.r !== tat.r) note('K-TOC-DO', 'nộp đề khi bật Pha 16 đọc ' + bat.r + ' lần (tắt: ' + tat.r + ') ' + JSON.stringify(bat.reads));
});

t('M-H2 mở trang chủ (xpMe) khi không có việc mới: không ghi Sheet; mở thẻ Nhóm khi không có việc mới: không ghi', () => {
  const w = world();
  nhom(w, 2);
  ok(w.call('xpMe')); ok(w.call('hoiDapNhom'));
  clearCache(w.g); w.g._resetStats();
  ok(w.call('xpMe'));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const w1 = sum(w.g._stats.writes);
  w.g._resetStats();
  ok(w.call('hoiDapNhom'));
  const w2 = sum(w.g._stats.writes);
  assert.strictEqual(w1 + w2, 0, 'ghi: ' + JSON.stringify(w.g._stats.writes));
});

/* ---------------- I. Riêng tư ---------------- */
t('M-I1 không lộ: bài làm của người hỏi với bạn, danh sách câu sai, mã HS trong mọi lệnh học sinh', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam();
  [w.a, b, c].forEach((h) => w.lam(e, h, [1, 2]));
  const q = ok(H(w, e, 1));
  ok(w.call('hoiDapTheoDoi', { id: q.id }, c));
  ok(w.call('hoiDapBaoCao', { id: q.id }, b));
  const xs = [ok(w.call('hoiDapXem', { id: q.id }, b)), ok(w.call('hoiDapNhom', {}, b)), ok(w.call('xpMe', {}, b))];
  const s = JSON.stringify(xs);
  assert.ok(!/"baiLam"/.test(JSON.stringify(xs[0])), 'bạn thấy bài làm của người hỏi');
  ['HS0001', b.id, c.id].forEach((id) => { if (s.includes(id)) note('K-LO-MA', 'lệnh học sinh trả mã ' + id); });
  assert.ok(!/baoCao"\s*:\s*\[/.test(JSON.stringify(xs[0])), 'bạn thấy ai báo cáo');
});

console.log(`\npha16-kiem-thu: ${passed} ca đạt, ${failed} ca không đạt, ${noted} ghi nhận`);
if (notes.length) console.log('Ghi nhận:\n- ' + notes.join('\n- '));
