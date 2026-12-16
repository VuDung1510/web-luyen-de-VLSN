// Kiểm thử độc lập Pha 9 (người kiểm thử) — phía máy chủ, viết theo docs/spec/pha-9-phong-thi.md (§1, §2, §4, §5; TC-9.4 phần API, 9.5 → 9.9, 9.12).
// node tests/pha9-kiem-thu.test.js
// Hộp đen qua gas-shim. Câu hỏi tự soạn; học sinh thứ hai tạo giả (PIN mặc định theo ngày sinh).
// TC-9.8 dùng khóa SECRET của shim để dựng token "hợp lệ chữ ký" (kẻ gian thật không có khóa này).
const assert = require('assert');
const crypto = require('crypto');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

const R = {}; // TC → { pass, ev: [] }
function t(tc, name, fn) {
  const e = R[tc] || (R[tc] = { pass: true, ev: [] });
  try { const ev = fn(); e.ev.push('✓ ' + name + (ev ? ' — ' + ev : '')); console.log('  ✓ ' + tc + ' ' + name + (ev ? ' — ' + ev : '')); }
  catch (err) { e.pass = false; e.ev.push('✗ ' + name + ': ' + err.message); console.error('  ✗ ' + tc + ' ' + name + '\n    ' + (err.stack || err).split('\n').slice(0, 5).join('\n    ')); process.exitCode = 1; }
}
function ok(r, what) { if (!r.ok) throw new Error((what || 'API') + ' lỗi: ' + r.error); return r.data; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];

// ---------- Thế giới thử ----------
// Code.gs tính "Số giây" bằng Date của chính nó (không qua nowMs_), nên tua giờ bằng cách thay Date trong ngữ cảnh vm
// (chỉ trong file test này, không sửa gas-shim). advance(ms) tua cả Date lẫn đồng hồ giả của shim.
function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  let kho = null;
  if (opts.bank) { kho = K.install(g, { rows: K.standardRows(), missingImages: 0 }); K.setSetting(g, { CHO_LUYEN_TAP: 'CO' }); }
  const T = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  const st = { A: ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token };
  const b = ok(g.call('adminSaveStudent', { token: T, student: { hoTen: 'Học sinh B giả', lop: '12A1', ngaySinh: '01/02/2008' } }));
  st.B = ok(g.call('loginPin', { studentId: b.id, pin: ['01', '02'].join('') })).token;
  const w = { g, T, st, kho, A: (a, x) => g.call(a, Object.assign({ token: T }, x || {})), S: (who, a, x) => g.call(a, Object.assign({ token: st[who || 'A'] }, x || {})) };
  if (kho) {
    let cur; let n = 0;
    do { const d = ok(w.A('adminPracticeSync', { filter: {}, mode: 'them', cursor: cur })); cur = d.tiepTuc; if (++n > 200) break; } while (cur != null && cur !== '' && cur !== false);
  }
  return w;
}
const sheetObjs = (g, name) => {
  const d = g._sheets[name]._data(); const h = d[0];
  return d.slice(1).filter((r) => r && r.some((v) => v !== '' && v != null)).map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i] === undefined ? '' : r[i]; }); return o; });
};
const kqRows = (g) => sheetObjs(g, 'KetQua');
const lastKQ = (g) => { const a = kqRows(g); return a[a.length - 1]; };
const COL_N = 'Số lần rời trang'; const COL_S = 'Giây rời trang';

// token
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
function decodeTok(tok) { const [a, s] = tok.split('.'); return { p: JSON.parse(Buffer.from(a.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')), a, s }; }
function signTok(key, payload) {
  const a = b64(JSON.stringify(payload));
  return a + '.' + crypto.createHmac('sha256', key).update(a).digest('base64').replace(/\+/g, '-').replace(/\//g, '_');
}

// Đề tự soạn: 4 câu TN đủ phương án (nội dung phân biệt), 1 TN thiếu phương án D, 1 DS, 1 TL
const OPT = (k) => ({ A: `Phương án ${k}-một`, B: `Phương án ${k}-hai`, C: `Phương án ${k}-ba`, D: `Phương án ${k}-bốn` });
function myQuestions() {
  return [
    Object.assign({ loai: 'TN', noiDung: 'Câu tự soạn 1 (TN đủ).', dapAn: 'A', diem: 0.25, chuDe: 'Thử' }, OPT(1)),
    Object.assign({ loai: 'TN', noiDung: 'Câu tự soạn 2 (TN đủ).', dapAn: 'B', diem: 0.25, chuDe: 'Thử' }, OPT(2)),
    Object.assign({ loai: 'TN', noiDung: 'Câu tự soạn 3 (TN đủ).', dapAn: 'C', diem: 0.25, chuDe: 'Thử' }, OPT(3)),
    Object.assign({ loai: 'TN', noiDung: 'Câu tự soạn 4 (TN đủ).', dapAn: 'D', diem: 0.25, chuDe: 'Thử' }, OPT(4)),
    // trình soạn đề bắt buộc đủ 4 phương án → lưu với D rồi xóa ô D thẳng trên Sheet (blankD) để có câu thiếu phương án
    { loai: 'TN', noiDung: 'Câu tự soạn 5 (TN thiếu D).', A: 'Năm-một', B: 'Năm-hai', C: 'Năm-ba', D: 'Năm-bốn', dapAn: 'B', diem: 0.25, chuDe: 'Thử' },
    { loai: 'DS', noiDung: 'Câu tự soạn 6 (Đúng/Sai).', A: 'Ý a tự soạn', B: 'Ý b tự soạn', C: 'Ý c tự soạn', D: 'Ý d tự soạn', dapAn: 'DSDS', diem: 1, chuDe: 'Thử' },
    { loai: 'TL', noiDung: 'Câu tự soạn 7 (trả lời ngắn).', dapAn: '12,5', diem: 0.25, chuDe: 'Thử' }
  ];
}
function saveExam(w, patch, qs) {
  return ok(w.A('adminSaveExam', { exam: Object.assign({ tieuDe: 'Đề thử Pha 9', lop: '', thoiGian: 30, trangThai: 'MO', soLanLam: 0, hienLoiGiai: 'NGAY' }, patch || {}), questions: qs || myQuestions() }), 'adminSaveExam').id;
}
function blankD(w, examId) {
  const d = w.g._sheets.CauHoi._data(); const h = d[0];
  const r = d.find((x) => x[h.indexOf('Mã đề')] === examId && x[h.indexOf('Nội dung')] === 'Câu tự soạn 5 (TN thiếu D).');
  r[h.indexOf('D')] = '';
  Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]);
}
const ORIG = myQuestions(); ORIG[4].D = '';
const origByND = new Map(ORIG.map((q) => [q.noiDung, q]));
const ordOf = (q) => { const o = origByND.get(q.noiDung); if (!o) return null; return ['A', 'B', 'C', 'D'].map((L) => { const k = ['A', 'B', 'C', 'D'].find((X) => o[X] === q[L] && q[L] !== ''); return k || (q[L] === '' ? '_' : '?'); }).join(''); };
// Chữ hiển thị chứa nội dung phương án gốc `origLetter`
const dispOf = (q, origLetter) => { const o = origByND.get(q.noiDung); return ['A', 'B', 'C', 'D'].find((L) => q[L] === o[origLetter]); };
function fullAnswers(start, wrongFor) {
  const ans = {};
  start.questions.forEach((q) => {
    const o = origByND.get(q.noiDung);
    if (q.loai === 'TN') ans[q.stt] = dispOf(q, wrongFor && wrongFor[o.noiDung] ? wrongFor[o.noiDung] : o.dapAn);
    else if (q.loai === 'DS') ans[q.stt] = o.dapAn.split('');
    else ans[q.stt] = o.dapAn;
  });
  return ans;
}

// ================= TC-9.5 rời trang: ghép giá trị =================
console.log('TC-9.5 — máy chủ kẹp roiTrang');
(() => {
  const w = world();
  const id = saveExam(w, { tieuDe: 'Đề rời trang' });
  const run = (roiTrang, elapsedMs, who) => {
    const s = ok(w.S(who, 'startExam', { examId: id }), 'startExam');
    w.g._tua(elapsedMs == null ? 60000 : elapsedMs);
    const body = { attemptToken: s.attemptToken, answers: {} };
    if (roiTrang !== undefined) body.roiTrang = roiTrang;
    const r = ok(w.S(who, 'submitExam', body), 'submitExam');
    const row = lastKQ(w.g);
    return { r, row, n: row[COL_N], s: row[COL_S], sec: row['Số giây'] };
  };
  const isInt = (v) => typeof v === 'number' && Number.isInteger(v);
  t('TC-9.5', 'KetQua có 2 cột mới ở cuối', () => {
    const h = w.g._sheets.KetQua._data()[0];
    assert.deepStrictEqual(h.slice(-2), [COL_N, COL_S]);
    return 'tiêu đề cuối: ' + JSON.stringify(h.slice(-3));
  });
  t('TC-9.5', 'hợp lệ {n:2,s:8}, làm 60 s → ghi 2 / 8', () => {
    const x = run({ n: 2, s: 8 });
    assert.strictEqual(x.n, 2); assert.strictEqual(x.s, 8);
    return `n=${x.n} s=${x.s} số giây=${x.sec}`;
  });
  t('TC-9.5', 'n âm → 0', () => { const x = run({ n: -3, s: 4 }); assert.strictEqual(x.n, 0); assert(isInt(x.s) && x.s >= 0 && x.s <= x.sec); return `n=${x.n} s=${x.s}`; });
  t('TC-9.5', 'n là chữ → 0', () => { const x = run({ n: 'abc', s: 'xyz' }); assert.strictEqual(x.n, 0); assert.strictEqual(x.s, 0); return `n=${x.n} s=${x.s}`; });
  t('TC-9.5', 'n quá lớn (100000) → kẹp ≤ 9999 hoặc 0', () => { const x = run({ n: 100000, s: 1 }); assert(isInt(x.n) && x.n >= 0 && x.n <= 9999, 'n=' + x.n); return `n=${x.n}`; });
  t('TC-9.5', 'n = 9999 giữ nguyên (biên)', () => { const x = run({ n: 9999, s: 0 }); assert.strictEqual(x.n, 9999); return `n=${x.n}`; });
  t('TC-9.5', 'n số lẻ (2.7) → số nguyên trong 0–9999', () => { const x = run({ n: 2.7, s: 1.5 }); assert(isInt(x.n) && isInt(x.s), `n=${x.n} s=${x.s}`); return `n=${x.n} s=${x.s}`; });
  t('TC-9.5', 's lớn hơn số giây làm bài (s=500, làm 60 s) → kẹp ≤ 60 hoặc 0', () => { const x = run({ n: 1, s: 500 }); assert(isInt(x.s) && x.s >= 0 && x.s <= x.sec, `s=${x.s} sec=${x.sec}`); return `s=${x.s} (số giây ${x.sec})`; });
  t('TC-9.5', 's âm → 0', () => { const x = run({ n: 1, s: -20 }); assert.strictEqual(x.s, 0); return `s=${x.s}`; });
  t('TC-9.5', 'roiTrang không phải đối tượng ("rác") → 0 hoặc trống, không lỗi', () => { const x = run('rác'); assert((x.n === 0 || x.n === '') && (x.s === 0 || x.s === ''), `n=${JSON.stringify(x.n)} s=${JSON.stringify(x.s)}`); return `n=${JSON.stringify(x.n)} s=${JSON.stringify(x.s)}`; });
  t('TC-9.5', 'thiếu roiTrang → hai ô để trống; API giáo viên trả roiTrang null', () => {
    const x = run(undefined);
    assert.strictEqual(x.n, ''); assert.strictEqual(x.s, '');
    const ar = ok(w.A('adminResults')).find((r) => r.id === x.r.id);
    assert.strictEqual(ar.roiTrang, null, 'adminResults.roiTrang=' + JSON.stringify(ar.roiTrang));
    return `ô n=${JSON.stringify(x.n)} s=${JSON.stringify(x.s)}, adminResults.roiTrang=${ar.roiTrang}`;
  });
  t('TC-9.5', 'luyện tập không có ô rời trang (KetQuaLuyenTap)', () => {
    const h = w.g._sheets.KetQuaLuyenTap ? w.g._sheets.KetQuaLuyenTap._data()[0] : [];
    assert(!h.includes(COL_N), 'KetQuaLuyenTap có cột rời trang');
    return 'KetQuaLuyenTap không có cột rời trang';
  });
})();

// ================= TC-9.4 (API) =================
console.log('TC-9.4 — chỉ giáo viên thấy rời trang (API)');
(() => {
  const w = world();
  const id = saveExam(w, { tieuDe: 'Đề rời trang 9.4' });
  const s = ok(w.S('A', 'startExam', { examId: id }));
  w.g._tua(90000);
  const r = ok(w.S('A', 'submitExam', { attemptToken: s.attemptToken, answers: {}, roiTrang: { n: 3, s: 25 } }));
  t('TC-9.4', 'phản hồi submitExam (học sinh) không có roiTrang', () => {
    assert(!/roiTrang/.test(JSON.stringify(r)), 'có roiTrang trong phản hồi nộp bài'); return 'không có khóa roiTrang*';
  });
  t('TC-9.4', 'adminResults có roiTrang=3, roiTrangGiay=25', () => {
    const a = ok(w.A('adminResults')).find((x) => x.id === r.id);
    assert.strictEqual(a.roiTrang, 3); assert.strictEqual(a.roiTrangGiay, 25); return `roiTrang=${a.roiTrang}, roiTrangGiay=${a.roiTrangGiay}`;
  });
  t('TC-9.4', 'adminExamStats (danh sách bài nộp) có roiTrang', () => {
    const st = ok(w.A('adminExamStats', { examId: id }));
    const j = JSON.stringify(st);
    assert(/"roiTrang":3/.test(j) && /"roiTrangGiay":25/.test(j), 'không thấy roiTrang trong thống kê đề');
    return 'thấy "roiTrang":3, "roiTrangGiay":25';
  });
  t('TC-9.4', 'getResult vai giáo viên có roiTrang', () => {
    const d = ok(w.A('getResult', { resultId: r.id }));
    assert.strictEqual(d.roiTrang, 3); assert.strictEqual(d.roiTrangGiay, 25); return `roiTrang=${d.roiTrang}`;
  });
  t('TC-9.4', 'getResult / myResults / bootstrap / listExams vai học sinh không có roiTrang', () => {
    const parts = { getResult: ok(w.S('A', 'getResult', { resultId: r.id })), myResults: ok(w.S('A', 'myResults')), listExams: ok(w.S('A', 'listExams')) };
    const bs = w.S('A', 'bootstrap'); if (bs.ok) parts.bootstrap = bs.data;
    const lb = w.S('A', 'leaderboard', { examId: id }); if (lb.ok) parts.leaderboard = lb.data;
    const bad = Object.keys(parts).filter((k) => /roiTrang/.test(JSON.stringify(parts[k])));
    assert.deepStrictEqual(bad, []); return 'kiểm ' + Object.keys(parts).join(', ') + ': không có roiTrang';
  });
})();

// ================= TC-9.6 trộn phương án =================
console.log('TC-9.6 — trộn phương án');
(() => {
  const w = world();
  const id = saveExam(w, { tieuDe: 'Đề trộn', tronPA: true });
  blankD(w, id);
  const starts = []; for (let i = 0; i < 20; i++) starts.push(ok(w.S(i % 2 ? 'B' : 'A', 'startExam', { examId: id })));
  const q1 = (s) => s.questions.find((q) => q.noiDung === ORIG[0].noiDung);
  t('TC-9.6', 'nhiều lượt có thứ tự A–D khác nhau', () => {
    const orders = new Set(starts.map((s) => s.questions.filter((q) => q.loai === 'TN' && origByND.get(q.noiDung).D).map(ordOf).join('|')));
    assert(orders.size >= 2, 'mọi lượt cùng thứ tự');
    const q1o = new Set(starts.map((s) => ordOf(q1(s))));
    assert(q1o.size >= 2, 'câu 1 luôn cùng thứ tự');
    return `${orders.size}/20 bộ thứ tự khác nhau; câu 1 có ${q1o.size} hoán vị (${[...q1o].slice(0, 5).join(',')}…)`;
  });
  t('TC-9.6', 'nội dung phương án chỉ đổi chỗ (đủ 4, không mất/thêm)', () => {
    starts.forEach((s) => s.questions.filter((q) => q.loai === 'TN' && origByND.get(q.noiDung).D).forEach((q) => {
      const o = ordOf(q); assert(/^[ABCD]{4}$/.test(o) && new Set(o).size === 4, 'hoán vị lỗi ' + o);
    }));
    return 'mọi câu TN đủ 4 phương án là hoán vị';
  });
  t('TC-9.6', 'token có pm khớp nội dung hiển thị (ô A chứa phương án gốc pm[0])', () => {
    let checked = 0;
    starts.forEach((s) => {
      const p = decodeTok(s.attemptToken).p; assert(p.pm && typeof p.pm === 'object', 'không có pm');
      s.questions.forEach((q) => { const o = ordOf(q); const pm = p.pm[q.stt] || p.pm[String(q.stt)]; if (q.loai === 'TN' && origByND.get(q.noiDung).D) { if (o !== 'ABCD') { assert.strictEqual(pm, o, `stt ${q.stt}`); checked++; } } else assert(!pm, 'câu không đảo có pm: ' + q.stt); });
    });
    return `${checked} câu đã đảo khớp pm`;
  });
  // Nộp: lượt 0 trả lời đúng hết theo nội dung; lượt 1 chọn sai câu 1 → phương án gốc "C"
  const subs = [];
  t('TC-9.6', 'chọn đúng phương án có nội dung đúng → đủ điểm', () => {
    const ev = [];
    for (let i = 0; i < 4; i++) {
      const s = starts[i];
      const r = ok(w.S(i % 2 ? 'B' : 'A', 'submitExam', { attemptToken: s.attemptToken, answers: fullAnswers(s) }));
      subs.push({ s, r });
      assert.strictEqual(r.diem, 10, `lượt ${i}: điểm ${r.diem}`);
      ev.push(`lượt ${i} (câu1 ${ordOf(q1(s))}) = ${r.diem}`);
    }
    return ev.join('; ');
  });
  t('TC-9.6', 'chiTiet.a ghi chữ gốc (kể cả khi chọn sai)', () => {
    // lượt 4: câu 1 chọn phương án gốc C, câu 2 chọn phương án gốc D
    const s = starts[4];
    const ans = fullAnswers(s, { [ORIG[0].noiDung]: 'C', [ORIG[1].noiDung]: 'D' });
    const r = ok(w.S('A', 'submitExam', { attemptToken: s.attemptToken, answers: ans }));
    const row = kqRows(w.g).find((x) => x['Mã bài'] === r.id);
    const ct = JSON.parse(row['Chi tiết (JSON)']);
    const sttOf = (nd) => s.questions.find((q) => q.noiDung === nd).stt;
    const c1 = ct.find((c) => c.s === sttOf(ORIG[0].noiDung)); const c2 = ct.find((c) => c.s === sttOf(ORIG[1].noiDung)); const c3 = ct.find((c) => c.s === sttOf(ORIG[2].noiDung));
    assert.strictEqual(c1.a, 'C', 'câu 1 a=' + c1.a + ' (hiển thị ' + ans[sttOf(ORIG[0].noiDung)] + ')');
    assert.strictEqual(c2.a, 'D', 'câu 2 a=' + c2.a);
    assert.strictEqual(c3.a, 'C', 'câu 3 (đúng) a=' + c3.a);
    // các lượt trước: a = đáp án gốc
    subs.forEach(({ r: rr }) => { const ct2 = JSON.parse(kqRows(w.g).find((x) => x['Mã bài'] === rr.id)['Chi tiết (JSON)']); ct2.filter((c) => c.l === 'TN').forEach((c) => { const q = ORIG.find((o) => o.loai === 'TN' && c.a === o.dapAn); assert(q, 'chiTiet TN a=' + c.a + ' không phải chữ gốc đúng'); }); });
    return `câu 1: hiển thị ${ans[sttOf(ORIG[0].noiDung)]} → a=${c1.a}; câu 2: hiển thị ${ans[sttOf(ORIG[1].noiDung)]} → a=${c2.a}; điểm ${r.diem}`;
  });
  t('TC-9.6', 'thống kê lựa chọn theo chữ gốc', () => {
    const st = ok(w.A('adminExamStats', { examId: id }));
    const sq = (nd) => st.questions.find((q) => q.noiDung === nd);
    const a = sq(ORIG[0].noiDung).choices; const b = sq(ORIG[1].noiDung).choices;
    assert.strictEqual(a.A, 4, 'câu 1 chọn A (đúng gốc) phải 4: ' + JSON.stringify(a));
    assert.strictEqual(a.C, 1, 'câu 1 chọn C gốc phải 1: ' + JSON.stringify(a));
    assert.strictEqual(b.B, 4, JSON.stringify(b)); assert.strictEqual(b.D, 1, JSON.stringify(b));
    assert.strictEqual(sq(ORIG[0].noiDung).dapAn, 'A');
    return `câu 1 choices=${JSON.stringify(a)}, câu 2 choices=${JSON.stringify(b)}`;
  });
  t('TC-9.6', 'xem lại bài (getResult) theo thứ tự đề gốc', () => {
    const d = ok(w.S('A', 'getResult', { resultId: subs[0].r.id }));
    const j = JSON.stringify(d);
    const q = (d.items || []).find((x) => x && x.noiDung === ORIG[0].noiDung);
    assert(q, 'không có items');
    assert.deepStrictEqual([q.A, q.B, q.C, q.D], [ORIG[0].A, ORIG[0].B, ORIG[0].C, ORIG[0].D], 'không theo thứ tự gốc');
    assert.strictEqual(q.answer, 'A'); assert.strictEqual(q.dapAn, 'A');
    const flag = Object.keys(d).filter((k) => /tron/i.test(k)).map((k) => k + '=' + JSON.stringify(d[k])).join(',');
    return `câu 1: A..D theo gốc, answer=${q.answer}, dapAn=${q.dapAn}; cờ trộn trong phản hồi: ${flag || '(không có khóa tron*)'}`;
  });
})();

// ================= TC-9.7 không đảo =================
console.log('TC-9.7 — không đảo khi không được phép');
(() => {
  const w = world({ bank: true });
  const id = saveExam(w, { tieuDe: 'Đề trộn 9.7', tronPA: true });
  blankD(w, id);
  const starts = []; for (let i = 0; i < 30; i++) starts.push(ok(w.S('A', 'startExam', { examId: id })));
  const by = (s, i) => s.questions.find((q) => q.noiDung === ORIG[i].noiDung);
  t('TC-9.7', 'TN thiếu phương án, DS, TL không đảo (30 lượt, đề bật trộn)', () => {
    starts.forEach((s) => {
      const q5 = by(s, 4); assert.deepStrictEqual([q5.A, q5.B, q5.C, q5.D || ''], ['Năm-một', 'Năm-hai', 'Năm-ba', ''], 'TN thiếu D bị đảo');
      const q6 = by(s, 5); assert.deepStrictEqual([q6.A, q6.B, q6.C, q6.D], [ORIG[5].A, ORIG[5].B, ORIG[5].C, ORIG[5].D], 'DS bị đảo');
      const q7 = by(s, 6); assert(!q7.A || q7.A === '', 'TL có phương án?');
      const pm = decodeTok(s.attemptToken).p.pm || {};
      [q5, q6, q7].forEach((q) => assert(!pm[q.stt], 'pm có câu ' + q.stt));
    });
    const shuffled = starts.filter((s) => ordOf(by(s, 0)) !== 'ABCD').length;
    return `30 lượt: câu thiếu D/DS/TL giữ nguyên; câu TN đủ bị đảo ${shuffled}/30 lượt`;
  });
  t('TC-9.7', 'đề tắt trộn → không đảo, token không có pm', () => {
    const id2 = saveExam(w, { tieuDe: 'Đề không trộn', tronPA: false });
    blankD(w, id2);
    for (let i = 0; i < 15; i++) {
      const s = ok(w.S('A', 'startExam', { examId: id2 }));
      s.questions.filter((q) => q.loai === 'TN').forEach((q) => assert.strictEqual(ordOf(q).replace(/_/g, ''), 'ABCD'.slice(0, ordOf(q).replace(/_/g, '').length), 'đảo khi tắt'));
      const pm = decodeTok(s.attemptToken).p.pm; assert(!pm || Object.keys(pm).length === 0, 'có pm');
    }
    return '15 lượt đều đúng thứ tự gốc';
  });
  t('TC-9.7', 'đề cũ (DEMAU, ô trống) không đảo', () => {
    const ex = ok(w.A('adminGetExam', { examId: 'DEMAU' }));
    const map = new Map(ex.questions.map((q) => [q.stt, q]));
    for (let i = 0; i < 10; i++) {
      const s = ok(w.S('A', 'startExam', { examId: 'DEMAU' }));
      s.questions.filter((q) => q.loai === 'TN').forEach((q) => { const o = map.get(q.stt); assert.deepStrictEqual([q.A, q.B, q.C, q.D], [o.A, o.B, o.C, o.D]); });
    }
    return '10 lượt DEMAU giữ nguyên';
  });
  t('TC-9.7', 'lượt luyện tập không đảo (token không pm, phương án đúng thứ tự kho)', () => {
    const KO = ['Phương án một $x = 1$.', 'Phương án hai.', 'Phương án ba.', 'Phương án bốn.'];
    let n = 0;
    for (let i = 0; i < 5; i++) {
      const s = ok(w.S('A', 'practiceStart', { kieu: 'TU_TAO', so: { TN: 5 }, phut: 5 }), 'practiceStart');
      const pm = decodeTok(s.attemptToken).p.pm; assert(!pm || Object.keys(pm).length === 0, 'luyện tập có pm');
      s.questions.filter((q) => q.loai === 'TN' && q.A && q.A.startsWith('Phương án')).forEach((q) => { assert.deepStrictEqual([q.A, q.B, q.C, q.D], KO); n++; });
    }
    assert(n > 0, 'không có câu TN để kiểm');
    return `${n} câu TN luyện tập đúng thứ tự kho, không có pm`;
  });
})();

// ================= TC-9.8 token & lộ đáp án =================
console.log('TC-9.8 — token có chữ ký, không lộ đáp án');
(() => {
  const w = world();
  const id = saveExam(w, { tieuDe: 'Đề trộn 9.8', tronPA: true });
  blankD(w, id);
  let s; for (let i = 0; i < 30; i++) { s = ok(w.S('A', 'startExam', { examId: id })); if (Object.keys(decodeTok(s.attemptToken).p.pm || {}).length) break; }
  const d = decodeTok(s.attemptToken);
  t('TC-9.8', 'sửa pm trong token (giữ chữ ký cũ) → bị từ chối', () => {
    const p = JSON.parse(JSON.stringify(d.p)); const k = Object.keys(p.pm)[0]; p.pm[k] = 'ABCD' === p.pm[k] ? 'DCBA' : 'ABCD';
    const forged = b64(JSON.stringify(p)) + '.' + d.s;
    const r = w.S('A', 'submitExam', { attemptToken: forged, answers: {} });
    assert(!r.ok, 'máy chủ chấp nhận token sửa'); return 'lỗi: ' + r.error;
  });
  t('TC-9.8', 'xóa pm khỏi token (giữ chữ ký) → bị từ chối', () => {
    const p = JSON.parse(JSON.stringify(d.p)); delete p.pm;
    const r = w.S('A', 'submitExam', { attemptToken: b64(JSON.stringify(p)) + '.' + d.s, answers: {} });
    assert(!r.ok); return 'lỗi: ' + r.error;
  });
  t('TC-9.8', 'ký lại bằng khóa sai → bị từ chối', () => {
    const p = JSON.parse(JSON.stringify(d.p)); p.pm = {};
    const r = w.S('A', 'submitExam', { attemptToken: signTok('khoa-sai', p), answers: {} });
    assert(!r.ok); return 'lỗi: ' + r.error;
  });
  t('TC-9.8', 'token gốc vẫn nộp được (đối chứng)', () => { const r = ok(w.S('A', 'submitExam', { attemptToken: s.attemptToken, answers: fullAnswers(s) })); assert.strictEqual(r.diem, 10); return 'điểm ' + r.diem; });
  t('TC-9.8', 'phản hồi startExam không chứa đáp án / lời giải', () => {
    const s2 = ok(w.S('B', 'startExam', { examId: id }));
    const j = JSON.stringify(s2);
    assert(!/"(dapAn|loiGiai|saiSo)"\s*:/.test(j), 'có khóa đáp án');
    assert(!j.includes('12,5'), 'lộ đáp số TL'); assert(!j.includes('DSDS'), 'lộ đáp án DS');
    const pj = JSON.stringify(decodeTok(s2.attemptToken).p);
    assert(!/dapAn|loiGiai|"da"|DSDS|12,5/.test(pj), 'token chứa đáp án: ' + pj);
    Object.values(decodeTok(s2.attemptToken).p.pm || {}).forEach((v) => assert(/^[ABCD]{4}$/.test(v), 'pm lạ ' + v));
    return 'khóa: ' + Object.keys(s2).join(',') + '; token keys: ' + Object.keys(decodeTok(s2.attemptToken).p).join(',');
  });
})();

// ================= TC-9.9 lưu / đọc tùy chọn =================
console.log('TC-9.9 — lưu tùy chọn trộn phương án');
(() => {
  const w = world();
  const colIdx = () => w.g._sheets.DeThi._data()[0].indexOf('Trộn phương án');
  const cell = (id) => w.g._sheets.DeThi._data().find((r) => r[0] === id)[colIdx()];
  t('TC-9.9', 'DeThi có cột "Trộn phương án" (cuối, trước "Loại đề", "Thầy đóng lúc" của Pha 15)', () => { const h = w.g._sheets.DeThi._data()[0]; assert.strictEqual(h[h.length - 3], 'Trộn phương án'); assert.strictEqual(h[h.length - 2], 'Loại đề'); assert.strictEqual(h[h.length - 1], 'Thầy đóng lúc'); return 'cột ' + (colIdx() + 1); });
  let id;
  t('TC-9.9', 'lưu bật → ô CO, adminGetExam tronPA=true', () => {
    id = saveExam(w, { tieuDe: 'Đề lưu 9.9', tronPA: true });
    assert.strictEqual(cell(id), 'CO'); assert.strictEqual(ok(w.A('adminGetExam', { examId: id })).exam.tronPA, true);
    return `ô=${cell(id)}`;
  });
  t('TC-9.9', 'lưu lại (đề có sẵn) tắt → ô KHONG, tronPA=false; bật lại → true', () => {
    const ex = ok(w.A('adminGetExam', { examId: id }));
    ok(w.A('adminSaveExam', { exam: Object.assign({}, ex.exam, { tronPA: false }), questions: ex.questions }));
    assert.strictEqual(cell(id), 'KHONG'); assert.strictEqual(ok(w.A('adminGetExam', { examId: id })).exam.tronPA, false);
    const ex2 = ok(w.A('adminGetExam', { examId: id }));
    ok(w.A('adminSaveExam', { exam: Object.assign({}, ex2.exam, { tronPA: true }), questions: ex2.questions }));
    assert.strictEqual(ok(w.A('adminGetExam', { examId: id })).exam.tronPA, true);
    return 'KHONG → CO giữ đúng';
  });
  t('TC-9.9', 'đề cũ ô trống → Không (adminGetExam, adminListExams)', () => {
    assert.strictEqual(cell('DEMAU') === '' || cell('DEMAU') === 'KHONG', true, 'ô DEMAU=' + cell('DEMAU'));
    w.g._sheets.DeThi._data().find((r) => r[0] === 'DEMAU')[colIdx()] = '';
    Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]);
    assert.strictEqual(ok(w.A('adminGetExam', { examId: 'DEMAU' })).exam.tronPA, false);
    return 'ô trống → tronPA=false';
  });
  t('TC-9.9', 'Sheet cũ thiếu hẳn cột "Trộn phương án": vẫn đọc và làm bài được', () => {
    const g = createContext({ quiet: true, codePath: require('path').join(__dirname, 'fixtures', 'Code-1.0.0.gs') });
    g.setup();
    // nạp dữ liệu Sheet 1.0.0 vào máy chủ mới
    const g2 = createContext({ quiet: true });
    Object.keys(g._sheets).forEach((n) => { const sh = g2._sheets[n] || g2.SpreadsheetApp.getActiveSpreadsheet().insertSheet(n); sh._setData(g._sheets[n]._data()); });
    g2._props.SECRET = 'khoa-thu';
    const h0 = g2._sheets.DeThi._data()[0]; assert(!h0.includes('Trộn phương án'));
    const pw = g2._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
    const T = ok(g2.call('loginAdminPassword', { password: pw })).token;
    assert.strictEqual(ok(g2.call('adminGetExam', { token: T, examId: 'DEMAU' })).exam.tronPA, false);
    const S = ok(g2.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
    const s = ok(g2.call('startExam', { token: S, examId: 'DEMAU' }));
    const r = ok(g2.call('submitExam', { token: S, attemptToken: s.attemptToken, answers: { 1: 'C' }, roiTrang: { n: 1, s: 0 } }));
    return 'đọc được, tronPA=false; nộp bài OK (điểm ' + r.diem + ')';
  });
})();

// ================= TC-9.12 số bạn đã làm =================
console.log('TC-9.12 — soNguoiLam');
(() => {
  const w = world({ bank: true });
  const id = saveExam(w, { tieuDe: 'Đề đếm người' });
  const id0 = saveExam(w, { tieuDe: 'Đề chưa ai làm' });
  const sub = (who, eid) => { const s = ok(w.S(who, 'startExam', { examId: eid })); return ok(w.S(who, 'submitExam', { attemptToken: s.attemptToken, answers: {} })); };
  const cnt = (eid, who) => ok(w.S(who || 'A', 'listExams')).find((e) => e.id === eid).soNguoiLam;
  t('TC-9.12', 'đề chưa ai làm → 0', () => { assert.strictEqual(cnt(id0), 0); return 'soNguoiLam=0'; });
  t('TC-9.12', 'A nộp 2 lần → 1', () => { sub('A', id); sub('A', id); assert.strictEqual(cnt(id), 1); return 'soNguoiLam=1 (2 bài của 1 em)'; });
  t('TC-9.12', 'thêm B nộp 1 lần → 2 (cả hai học sinh thấy như nhau)', () => { sub('B', id); assert.strictEqual(cnt(id, 'A'), 2); assert.strictEqual(cnt(id, 'B'), 2); return 'soNguoiLam=2'; });
  t('TC-9.12', 'bài luyện tập không tính; đề khác không bị ảnh hưởng', () => {
    const s = ok(w.S('A', 'practiceStart', { kieu: 'TU_TAO', so: { TN: 5 }, phut: 5 }));
    ok(w.S('A', 'submitExam', { attemptToken: s.attemptToken, answers: {} }));
    assert.strictEqual(cnt(id0), 0); assert.strictEqual(cnt(id), 2); return 'đề chưa làm vẫn 0, đề đã làm vẫn 2';
  });
  t('TC-9.12', 'xóa bài của B → về 1', () => {
    const rid = ok(w.A('adminResults')).find((r) => r.examId === id && r.studentId !== 'HS0001').id;
    const d = w.A('adminDeleteResult', { resultId: rid }); if (!d.ok) return 'không xóa được (' + d.error + '), bỏ qua';
    Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]);
    assert.strictEqual(cnt(id), 1); return 'soNguoiLam=1';
  });
})();

// ================= Tổng kết =================
console.log('\nTÓM TẮT');
Object.keys(R).sort((a, b) => parseFloat(a.slice(3)) - parseFloat(b.slice(3))).forEach((k) => console.log(`${k}: ${R[k].pass ? 'ĐẠT' : 'KHÔNG ĐẠT'}  (${R[k].ev.length} kiểm tra)`));
