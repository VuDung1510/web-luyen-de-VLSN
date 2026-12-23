// Test Pha 11 (người làm) — Nhiệm vụ ngày theo điểm yếu, phần máy chủ. node tests/pha11.test.js
// Dữ liệu tự soạn (kho giả tests/fixtures/kho-gia.js, câu nhập tay "Câu thử"), không chứa nội dung đề/kho thật.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { APP_VERSION: CUR_VERSION } = require('./version');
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
const J = (x) => JSON.parse(JSON.stringify(x));
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const payload = (tok) => JSON.parse(b64(tok.split('.')[0]));
const H = K.HEADER;
const col = (name) => H.indexOf(name);

// Code.gs tính "Số giây" bằng Date của chính nó → thay Date trong vm để tua giờ (như tests/pha9-kiem-thu.test.js).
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
  if (opts.clock !== false) patchClock(g);
  g.setup();
  const w = { g };
  w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => ok(g.call('adminSaveSettings', { token: w.tTok, settings: o }));
  if (opts.on !== false) w.set({ CHO_THANH_TICH: 'CO' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' })); // Pha 11: bỏ đề mẫu để tự quyết có đề mở hay không
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B'), tn(7, 'C'), tn(8, 'D')];
  w.makeExam = (tieuDe) => ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: tieuDe || 'Đề Pha 10', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, questions: w.qs })).id;
  /** Làm đề eid: n câu trả lời (đúng `dung` câu đầu), dùng `phut` phút, mục tiêu goal. */
  w.exam = (eid, o = {}) => {
    const n = o.n == null ? 8 : o.n, dung = o.dung == null ? n : o.dung;
    const s = ok(w.call('startExam', { examId: eid, mucTieu: o.goal == null ? '' : String(o.goal) }));
    const ans = {};
    s.questions.forEach((q, i) => {
      if (i >= n) return;
      const d = w.qs[q.stt - 1].dapAn;
      ans[q.stt] = i < dung ? d : (d === 'A' ? 'B' : 'A');
    });
    g._tua((o.phut == null ? 12 : o.phut) * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = () => w.table('ThanhTich').find((r) => r['Mã HS'] === 'HS0001') || null;
  w.st = () => g.findStudent_('HS0001');
  return w;
}

/** Thêm kho giả + luyện tập (cho đề luyện / khắc phục). */
function withBank(w) {
  const g = w.g;
  const k = K.install(g, {});
  w.set({ CHO_LUYEN_TAP: 'CO' });
  let r;
  do { r = ok(g.call('adminPracticeSync', { token: w.tTok, mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  w.byMa = Object.fromEntries(k.rows.map((x) => [x[0], x]));
  w.right = (ma) => {
    const x = w.byMa[ma];
    const d = String(x[col('Đáp án')]);
    if (/Phần I –/.test(x[col('Dạng câu hỏi')])) return d.trim();
    if (/Phần II –/.test(x[col('Dạng câu hỏi')])) return g.bankTF_(d).replace(/Đ/g, 'D').split('');
    return d;
  };
  w.wrong = (ma) => {
    const a = w.right(ma);
    if (Array.isArray(a)) return a.map((v) => (v === 'D' ? 'S' : 'D'));
    if (/^[ABCD]$/.test(a)) return a === 'A' ? 'B' : 'A';
    return '99999';
  };
  w.practice = (so, fn, phut) => {
    const s = ok(w.call('practiceStart', { kieu: 'TU_TAO', so, phut: 10 }));
    const q = payload(s.attemptToken).qids;
    const ans = {}; q.forEach((m, i) => { const v = fn(m, i); if (v != null) ans[i + 1] = v; });
    if (g._tua) g._tua((phut == null ? 4 : phut) * 60000);
    return { qids: q, res: ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans })) };
  };
  w.fix = () => ok(w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'MUOI_CAU' }));
  w.submitFix = (s, fn) => {
    const p = payload(s.attemptToken);
    const ans = {}; p.qids.forEach((q, i) => { ans[i + 1] = fn(q, p.goc[i]); });
    if (g._tua) g._tua(4 * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  };
  return w;
}
const fmt = (ms) => { const d = new Date(ms + 7 * 3600e3); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`; };
function backdateAll(w, sheet, daysAgo, from) {
  const rows = w.g._sheets[sheet]._data();
  const c = rows[0].indexOf('Nộp lúc');
  for (let i = from || 1; i < rows.length; i++) rows[i][c] = fmt(Date.now() - daysAgo * 86400e3);
  Object.keys(w.g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete w.g._cache[k]; });
}
const congOf = (xp) => Object.fromEntries((xp.cong || []).map((c) => [c.ma, c.xp]));


/** Nhiệm vụ hôm nay (xpMe). */
const clearCache = (g) => Object.keys(g._cache).forEach((k) => delete g._cache[k]);
const nvOf = (w) => ok(w.call('xpMe')).nv;
/** Soát N-1: luyện tập / nộp bài ở bước chuẩn bị đã chốt nhiệm vụ hôm nay → bỏ đi để chọn lại theo dữ liệu đã dựng. */
const resetNv = (w) => { const g = w.g, now = g.Date.now(), row = g.xpRowOf_('HS0001', true), s = g.xpState_(row, now); if (s.nv) { s.nv.ngay = '2000-01-01'; s.nv.lich = {}; g.xpSave_('HS0001', row, s, now); } clearCache(g); };
const mas = (nv) => nv.ds.map((x) => x.ma);
const taskOf = (nv, ma) => nv.ds.find((x) => x.ma === ma);
/** n câu sai trong Sổ tay (luyện tự tạo sai hết; mỗi bài luyện 5 câu). */
function wrongs(w, bai) { w.practice({ TN: 5 }, (m) => w.wrong(m)); }
/** Đề nhanh 1 bài, đúng `dung` câu đầu, tua phut phút. */
function quick(w, bai, dung, phut) {
  const s = ok(w.call('practiceStart', { kieu: 'NHANH', bai: [bai] }));
  const q = payload(s.attemptToken).qids;
  const ans = {}; q.forEach((m, i) => { ans[i + 1] = i < (dung == null ? q.length : dung) ? w.right(m) : w.wrong(m); });
  w.g._tua((phut == null ? 5 : phut) * 60000);
  return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
}
const nextDay = (w) => { const g = w.g; const now = g.Date.now(); const vn = new Date(now + 7 * 3600e3); const toMid = 24 * 3600e3 - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 60 * 60e3); };

console.log('Pha 11 — Nhiệm vụ ngày (máy chủ):');

t('Cấu hình: features có "nhiemVu", publicConfig.nhiemVu, CaiDat CHO_NHIEM_VU = CO, ThanhTich có cột "Nhiệm vụ (JSON)" ở cuối, câu thoại NV_XONG', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('nhiemVu'));
  assert.strictEqual(p.nhiemVu, true);
  assert.strictEqual(w.table('CaiDat').find((r) => r['Khóa'] === 'CHO_NHIEM_VU')['Giá trị'], 'CO');
  const h = w.g._sheets.ThanhTich._data()[0];
  assert.strictEqual(h[h.indexOf('Cập nhật') + 1], 'Nhiệm vụ (JSON)', 'ngay sau cột Pha 10 (Pha 12 thêm cột sau nữa)');
  assert.ok(w.table('LoiThoai').filter((r) => r['Tình huống'] === 'NV_XONG' || Object.values(r).includes('NV_XONG')).length >= 15);
});

t('TC-11.1 có đề thi mở chưa làm, Sổ tay câu đỏ + chưa phân loại → DE_THI (hạn gần nhất), SUA_CAU 3, GHI_CHU 3, có "Vì sao"', () => {
  const w = withBank(world());
  wrongs(w); wrongs(w);
  const e1 = ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: 'Đề xa', trangThai: 'MO', thoiGian: 30, ketThuc: '31/12/2030 21:00:00' }, questions: w.qs })).id;
  const e2 = ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: 'Đề gần', trangThai: 'MO', thoiGian: 30, ketThuc: '31/12/2029 21:00:00' }, questions: w.qs })).id;
  resetNv(w);
  const nv = nvOf(w);
  assert.deepStrictEqual(mas(nv), ['DE_THI', 'SUA_CAU', 'GHI_CHU']);
  assert.strictEqual(taskOf(nv, 'DE_THI').goi.examId, e2, 'hạn gần nhất');
  assert.ok(e1);
  assert.strictEqual(taskOf(nv, 'SUA_CAU').can, 3);
  assert.strictEqual(taskOf(nv, 'GHI_CHU').can, 3);
  assert.match(taskOf(nv, 'SUA_CAU').vs, /Sổ tay còn 10 câu đỏ/);
  assert.match(taskOf(nv, 'GHI_CHU').vs, /Còn 10 câu chưa phân loại lỗi/);
  assert.match(taskOf(nv, 'DE_THI').vs, /Đề đóng lúc 31\/12\/2029 21:00/);
  assert.deepStrictEqual(nv.luat, { NV: 10, NV_DU: 15 });
});

t('TC-11.2 không có đề mở, Sổ tay có bài sai nhiều nhất → DE_NHANH đúng bài; tắt Sổ tay → LUYEN_DE', () => {
  const w = withBank(world());
  wrongs(w);
  const nb = ok(w.call('notebook'));
  // đề luyện rút ngẫu nhiên nên có lúc nhiều chương (hoặc nhiều bài) bằng số câu sai: bài đứng đầu của chương nặng nhất nào cũng đúng
  const dau = (a) => a.filter((x) => x.so === Math.max(...a.map((y) => y.so)));
  const top = [].concat(...dau(nb.tongHop.hongKT.chuong).map((c) => dau(c.bai).map((x) => x.bai)));
  const nv = nvOf(w);
  assert.strictEqual(nv.ds[0].ma, 'DE_NHANH');
  assert.ok(top.includes(nv.ds[0].goi.bai), nv.ds[0].goi.bai + ' không nằm trong ' + top.join(' | '));
  assert.match(nv.ds[0].vs, /Bài em còn nhiều câu đỏ\/vàng nhất trong Sổ tay \(\d+ câu\)/);
  const w2 = withBank(world());
  w2.set({ BAT_SO_TAY: 'KHONG' });
  wrongs(w2);
  const nv2 = nvOf(w2);
  assert.strictEqual(nv2.ds[0].ma, 'LUYEN_DE');
  assert.deepStrictEqual(mas(nv2), ['LUYEN_DE', 'CAU_SAI'], 'Sổ tay tắt: nhóm B là luyện câu đã sai, không có nhóm C');
});

t('TC-11.3 có lỗi lặp lại, ít hơn 3 câu chưa phân loại → ON_LOI đúng loại lỗi; ≥ 3 câu chưa phân loại → GHI_CHU', () => {
  const w = withBank(world());
  wrongs(w); wrongs(w); // 10 câu đỏ ở 2 bài → loại lỗi gắn ≥ 3 câu ở ≥ 2 bài là "lặp lại"
  const keys = ok(w.call('notebook')).items.map((x) => x.key);
  ok(w.call('notebookTag', { items: keys.slice(0, 8).map((k) => ({ key: k, ma: 'TINH_TOAN' })) }));
  resetNv(w);
  const nv = nvOf(w);
  const c = nv.ds.find((x) => x.nh === 'C');
  assert.strictEqual(c.ma, 'ON_LOI');
  assert.strictEqual(c.goi.loi, 'TINH_TOAN');
  const w2 = withBank(world());
  wrongs(w2); wrongs(w2);
  const k2 = ok(w2.call('notebook')).items.map((x) => x.key);
  ok(w2.call('notebookTag', { items: k2.slice(0, 7).map((k) => ({ key: k, ma: 'TINH_TOAN' })) }));
  assert.strictEqual(nvOf(w2).ds.find((x) => x.nh === 'C').ma, 'GHI_CHU', 'còn 3 câu chưa phân loại → phân loại trước');
});

t('TC-11.4 luyện tập tắt, không đề mở, Sổ tay trống → 0 nhiệm vụ; chỉ 1 nhiệm vụ → xong là có NV và NV_DU', () => {
  const w = world();
  assert.deepStrictEqual(nvOf(w).ds, []);
  const w2 = world();
  const eid = w2.makeExam();
  const nv = nvOf(w2);
  assert.deepStrictEqual(mas(nv), ['DE_THI']);
  const r = w2.exam(eid);
  assert.deepStrictEqual(congOf(r.xp), { NOP: 20, DUNG: 8, NV: 10, NV_DU: 15 });
  assert.deepStrictEqual(r.xp.nv.moiXong, ['DE_THI']);
  assert.strictEqual(r.xp.nv.duMoi, true);
  assert.ok(r.xp.thoai.NV_XONG.length > 0, 'có câu thoại NV_XONG');
});

t('TC-11.5 gọi xpMe 3 lần trong ngày → cùng nhiệm vụ, ghi ThanhTich 1 lần; sang ngày mới → bộ mới, lịch có ngày cũ, giữ ≤ 7 ngày', () => {
  const w = world();
  w.makeExam();
  const g = w.g;
  let writes = 0;
  const upd = g.updateRow_, app = g.appendRows_;
  g.updateRow_ = function (n) { if (n === 'ThanhTich') writes++; return upd.apply(this, arguments); };
  g.appendRows_ = function (n) { if (n === 'ThanhTich') writes++; return app.apply(this, arguments); };
  const a = nvOf(w); g._tua(60000); const b = nvOf(w); g._tua(60000); const c = nvOf(w);
  g.updateRow_ = upd; g.appendRows_ = app;
  assert.deepStrictEqual(a.ds, b.ds); assert.deepStrictEqual(b.ds, c.ds);
  assert.strictEqual(writes, 1);
  const day1 = a.lich7[6].ngay;
  for (let i = 0; i < 9; i++) { nextDay(w); nvOf(w); }
  const row = JSON.parse(w.tt()['Nhiệm vụ (JSON)']);
  assert.ok(Object.keys(row.lich).length <= 7, 'giữ tối đa 7 ngày');
  assert.ok(!row.lich[day1], 'ngày quá 7 ngày đã bỏ');
  const nv = nvOf(w);
  assert.deepStrictEqual(nv.lich7[5].v, [0, 1], 'hôm qua: 0/1');
  assert.strictEqual(nv.lich7.length, 7);
});

t('TC-11.6 đề nhanh nghiêm túc → DE_NHANH xong, +10 LUYEN +10 NV; đề nhanh nộp trống 5 giây → không đếm', () => {
  const w = withBank(world());
  wrongs(w);
  const nv = nvOf(w);
  const bai = nv.ds[0].goi.bai;
  const s = ok(w.call('practiceStart', { kieu: 'NHANH', bai: [bai] }));
  w.g._tua(5000);
  const r0 = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: {} }));
  assert.ok(!r0.xp.nv, 'không đếm');
  const r = quick(w, bai);
  assert.strictEqual(congOf(r.xp).LUYEN, 10);
  assert.strictEqual(congOf(r.xp).NV, 10);
  assert.deepStrictEqual(r.xp.nv.moiXong, ['DE_NHANH']);
  assert.ok(taskOf(nvOf(w), 'DE_NHANH').xong);
});

t('TC-11.7 bài khắc phục: 3 câu gốc đỏ → vàng → SUA_CAU 3/3, +10 NV; làm lại cùng câu cùng màu → không đếm thêm', () => {
  const w = withBank(world());
  wrongs(w);
  assert.strictEqual(taskOf(nvOf(w), 'SUA_CAU').can, 3);
  const s = w.fix();
  const r = w.submitFix(s, (q) => w.right(q));
  const kp = congOf(r.xp).KHAC_PHUC;
  assert.ok(kp >= 15, 'ít nhất 3 câu lên màu: ' + kp);
  const t1 = taskOf(nvOf(w), 'SUA_CAU');
  assert.strictEqual(t1.da, 3); assert.strictEqual(t1.xong, 1);
  assert.ok(r.xp.cong.some((c) => c.ma === 'NV'));
  const nvRows = w.table('NhatKyXP').filter((x) => x['Nguồn'] === 'NV:SUA_CAU').length;
  w.g._tua(3600e3);
  w.submitFix(w.fix(), (q) => w.right(q));
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Nguồn'] === 'NV:SUA_CAU').length, nvRows);
});

t('TC-11.8 ghi chú rác / ngắn → không đếm; chọn loại lỗi + ghi chú thật → đếm; sửa lại → không đếm lần hai; trả xp.nv', () => {
  const w = withBank(world());
  wrongs(w);
  const [A, B] = ok(w.call('notebook')).items.map((x) => x.key);
  assert.strictEqual(taskOf(nvOf(w), 'GHI_CHU').can, 3);
  ok(w.call('notebookTag', { items: [{ key: A, ma: 'DOC_DE' }, { key: B, ma: 'DOC_DE' }] }));
  assert.ok(!ok(w.call('notebookNote', { key: A, text: 'ok' })).xp);
  const n1 = ok(w.call('notebookNote', { key: A, text: 'Đọc sót chữ không trong đề' }));
  assert.strictEqual(taskOf(n1.xp.nv, 'GHI_CHU').da, 1);
  ok(w.call('notebookNote', { key: A, text: 'Đọc sót chữ không — sửa lại' }));
  assert.strictEqual(taskOf(nvOf(w), 'GHI_CHU').da, 1);
});

t('TC-11.9 xong nhiệm vụ cuối → NV và NV_DU (+15), du = 1, câu NV_XONG; NhatKyXP có NV:<mã> và NV_DU', () => {
  const w = withBank(world());
  wrongs(w);
  const nv = nvOf(w);
  assert.deepStrictEqual(mas(nv), ['DE_NHANH', 'SUA_CAU', 'GHI_CHU']);
  quick(w, nv.ds[0].goi.bai);
  w.submitFix(w.fix(), (q) => w.right(q));
  // đề nhanh rút ngẫu nhiên có lúc trùng câu vừa sai (câu đã lên màu trước) → đề khắc phục đầu mới được 2/3 câu: làm thêm một đề
  for (let k = 0; k < 2 && !taskOf(nvOf(w), 'SUA_CAU').xong; k++) w.submitFix(w.fix(), (q) => w.right(q));
  const keys = ok(w.call('notebook')).items.filter((x) => x.loi.nguon !== 'HS').map((x) => x.key).slice(0, 3);
  ok(w.call('notebookTag', { items: keys.map((k) => ({ key: k, ma: 'CONG_THUC' })) }));
  ok(w.call('notebookNote', { key: keys[0], text: 'Nhầm công thức chu kỳ con lắc' }));
  ok(w.call('notebookNote', { key: keys[1], text: 'Quên điều kiện áp dụng định luật' }));
  const last = ok(w.call('notebookNote', { key: keys[2], text: 'Lẫn công thức áp suất với lực' }));
  assert.deepStrictEqual(congOf(last.xp), { GHI_CHU: 2, NV: 10, NV_DU: 15 });
  assert.strictEqual(last.xp.nv.du, 1);
  assert.ok(last.xp.thoai.NV_XONG);
  const log = w.table('NhatKyXP').map((x) => x['Nguồn']);
  ['NV:DE_NHANH', 'NV:SUA_CAU', 'NV:GHI_CHU'].forEach((k) => assert.ok(log.includes(k), k));
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'NV_DU').length, 1);
  assert.strictEqual(nvOf(w).duTuan, 1);
});

t('TC-11.10 (Q1) đã có 250 XP hôm nay → NOP nhận 0 (chạm trần) nhưng nhiệm vụ vẫn đếm, NV +10 và NV_DU +15 đủ (ngoài trần), XP hôm nay 275', () => {
  const w = world();
  const g = w.g;
  const eid = w.makeExam();
  nvOf(w);
  const now = g.Date.now();
  const row = g.xpRowOf_('HS0001', true); const s = g.xpState_(row, now); s.xpNgay = 250; s.xp = 250; g.xpSave_('HS0001', row, s, now);
  const r = w.exam(eid);
  assert.deepStrictEqual(congOf(r.xp), { NV: 10, NV_DU: 15 });
  assert.strictEqual(r.xp.chamTran, true);
  assert.strictEqual(r.xp.homNay, 275);
  assert.strictEqual(Number(w.tt()['XP trong ngày']), 275);
});

t('TC-11.11 cùng bài cộng hai lần (khóa lượt / cùng nguồn) → nhiệm vụ chỉ đếm một lần, NV một hàng', () => {
  const w = world();
  const g = w.g;
  w.makeExam(); w.makeExam('Đề 2');
  nvOf(w);
  const st = g.findStudent_('HS0001');
  const now = g.Date.now();
  g.xpAward_(st, [{ ma: 'NOP', nguon: 'R1' }], now, { once: 'a_x' });
  g.xpAward_(st, [{ ma: 'NOP', nguon: 'R1' }], now, { once: 'a_x' });
  g.xpAward_(st, [{ ma: 'NOP', nguon: 'R1' }], now, { once: 'a_y' });
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'NV').length, 1);
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'NOP').length, 2, 'XP gốc như Pha 10 (khóa lượt)');
});

t('TC-11.12 nvDoi: đổi việc cùng nhóm chưa bắt đầu → được; lần hai → lỗi; đã có tiến độ → lỗi; khác nhóm → lỗi', () => {
  const w = withBank(world());
  wrongs(w);
  w.makeExam();
  resetNv(w);
  const nv = nvOf(w);
  assert.strictEqual(nv.ds[0].ma, 'DE_THI');
  assert.strictEqual(nv.ds[0].coDoi, 1);
  const c = ok(w.call('nvDoi', { ma: 'DE_THI' }));
  assert.deepStrictEqual(c.chon.map((x) => x.ma), ['DE_NHANH', 'LUYEN_DE']);
  assert.match(err(w.call('nvDoi', { ma: 'DE_THI', moi: 'SUA_CAU' })), /cùng nhóm/);
  const d = ok(w.call('nvDoi', { ma: 'DE_THI', moi: 'LUYEN_DE' }));
  assert.strictEqual(d.nv.ds[0].ma, 'LUYEN_DE');
  assert.strictEqual(d.nv.doi, 1);
  assert.ok(d.nv.ds.every((x) => !x.coDoi));
  assert.match(err(w.call('nvDoi', { ma: 'SUA_CAU' })), /đã đổi 1 lần/);
  // đã có tiến độ
  const w2 = withBank(world());
  wrongs(w2);
  const [A] = ok(w2.call('notebook')).items.map((x) => x.key);
  nvOf(w2);
  ok(w2.call('notebookTag', { items: [{ key: A, ma: 'DOC_DE' }] }));
  ok(w2.call('notebookNote', { key: A, text: 'Đọc sót chữ không trong đề' }));
  assert.match(err(w2.call('nvDoi', { ma: 'GHI_CHU' })), /chưa bắt đầu/);
});

t('TC-11.13 CHO_NHIEM_VU = KHONG hoặc CHO_THANH_TICH = KHONG → không có nv, nộp bài không có NV, nvDoi báo tắt; XP gốc vẫn cộng', () => {
  const w = world();
  w.set({ CHO_NHIEM_VU: 'KHONG' });
  const eid = w.makeExam();
  assert.ok(!('nv' in ok(w.call('xpMe'))));
  assert.strictEqual(ok(w.g.call('publicConfig')).nhiemVu, false);
  const r = w.exam(eid);
  assert.deepStrictEqual(congOf(r.xp), { NOP: 20, DUNG: 8 });
  assert.match(err(w.call('nvDoi', { ma: 'DE_THI' })), /Nhiệm vụ ngày đang tắt/);
  assert.ok(!w.tt()['Nhiệm vụ (JSON)']);
  const w2 = world({ on: false });
  const e2 = w2.makeExam();
  ok(w2.call('xpMe'));
  w2.exam(e2);
  assert.ok(!w2.table('NhatKyXP').some((x) => x['Loại'] === 'NV'));
  assert.strictEqual(Number(w2.tt()['Tổng XP']), 28);
});

t('TC-11.14 lỗi phần nhiệm vụ (JSON hỏng, chọn nhiệm vụ ném lỗi) → trang chủ và nộp bài vẫn chạy, XP gốc đúng', () => {
  const w = world();
  const g = w.g;
  const eid = w.makeExam();
  const real = g.nvCands_;
  g.nvCands_ = () => { throw new Error('hỏng'); };
  const me = ok(w.call('xpMe'));
  assert.strictEqual(me.bat, true); assert.ok(!me.nv);
  assert.strictEqual(ok(w.call('bootstrap')).xp.bat, true);
  g.nvCands_ = real;
  const r1 = w.exam(eid);
  assert.strictEqual(congOf(r1.xp).NOP, 20); assert.strictEqual(congOf(r1.xp).DUNG, 8);
  // JSON hỏng trong ô nhiệm vụ
  const sh = g._sheets.ThanhTich._data();
  const col = sh[0].indexOf('Nhiệm vụ (JSON)');
  g._sheets.ThanhTich.getRange(2, col + 1).setValues([['{hỏng']]);
  clearCache(g);
  const r2 = w.exam(eid);
  assert.strictEqual(congOf(r2.xp).NOP, 20);
});

t('TC-11.15 Sheet cũ chưa có cột "Nhiệm vụ (JSON)" và khóa CHO_NHIEM_VU → chạy đúng, cột tự thêm ở cuối, XP cũ giữ nguyên', () => {
  const w = world();
  const g = w.g;
  const eid = w.makeExam();
  w.exam(eid); // có hàng ThanhTich kiểu Pha 10
  const sh = g._sheets.ThanhTich;
  const data = sh._data();
  const col = data[0].indexOf('Nhiệm vụ (JSON)');
  sh._setData(data.map((r) => r.filter((_, i) => i !== col)));
  const cd = g._sheets.CaiDat;
  const i = cd._data().findIndex((r) => r[0] === 'CHO_NHIEM_VU');
  cd.deleteRow(i + 1);
  clearCache(g);
  assert.ok(!g._sheets.ThanhTich._data()[0].includes('Nhiệm vụ (JSON)'));
  const xp0 = Number(w.tt()['Tổng XP']);
  w.makeExam('Đề mới');
  const nv = nvOf(w);
  assert.deepStrictEqual(mas(nv), ['DE_THI']);
  assert.ok(g._sheets.ThanhTich._data()[0].includes('Nhiệm vụ (JSON)'));
  assert.strictEqual(Number(w.tt()['Tổng XP']), xp0);
});

t('TC-11.16 adminXpLop có nvHomNay, nvTuan; học sinh gọi → lỗi quyền; không có PIN, email', () => {
  const w = world();
  const eid = w.makeExam();
  nvOf(w);
  w.exam(eid);
  const a = ok(w.g.call('adminXpLop', { token: w.tTok, lop: '12A1' }));
  assert.strictEqual(a.nhiemVu, true);
  const me = a.hocSinh.find((x) => x.id === 'HS0001');
  assert.deepStrictEqual(me.nvHomNay, [1, 1]);
  assert.strictEqual(me.nvTuan, 1);
  assert.ok(!/pin|email/i.test(JSON.stringify(a)));
  err(w.call('adminXpLop', { lop: '12A1' }));
});

t('TC-11.17 chọn nhiệm vụ không ngẫu nhiên: cùng dữ liệu gọi nvPick_ hai lần → giống hệt', () => {
  const w = withBank(world());
  wrongs(w); w.makeExam();
  const st = w.g.findStudent_('HS0001');
  const now = w.g.Date.now();
  assert.deepStrictEqual(J(w.g.nvPick_(st, now)), J(w.g.nvPick_(st, now)));
});

// ---------- soát code Pha 11 ----------
t('Soát N-1: nộp đề / đề nhanh / ghi chú khi chưa mở trang chủ trong ngày → vẫn đếm nhiệm vụ hôm nay', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid); // chưa gọi xpMe lần nào
  assert.ok(r.xp && r.xp.nv, 'có nv');
  assert.deepStrictEqual(r.xp.nv.moiXong, ['DE_THI']);
  const w2 = withBank(world());
  wrongs(w2);
  const bai = nvOf(w2).ds[0].goi.bai;
  nextDay(w2); // qua ngày, chưa mở trang chủ
  const q = quick(w2, bai);
  assert.ok(q.xp.nv && q.xp.nv.moiXong.length >= 1, JSON.stringify(q.xp.nv));
});

t('Soát N-2: xong đủ hôm qua, hôm nay chưa mở web → "Ngày đủ NV" (adminXpLop.nvTuan) vẫn đếm hôm qua', () => {
  const w = world();
  const eid = w.makeExam();
  nvOf(w);
  w.exam(eid);
  const wk = w.g.xpWeek_(w.g.Date.now());
  nextDay(w);
  w.tTok = ok(w.g.call('loginAdminPassword', { password: pwOf(w.g) })).token; // phiên quản trị 1 ngày: chạy sát sau nửa đêm thì nextDay tua quá 24 giờ
  const me = () => ok(w.g.call('adminXpLop', { token: w.tTok, lop: '12A1' })).hocSinh.find((x) => x.id === 'HS0001');
  if (w.g.xpWeek_(w.g.Date.now()) === wk) assert.strictEqual(me().nvTuan, 1);
  else assert.strictEqual(me().nvTuan, 0, 'sang tuần mới');
});

t('Soát N-3: trang chủ chờ khóa ngắn (5 giây); khóa bận → trang chủ vẫn trả về, lần sau tạo nhiệm vụ', () => {
  const w = world();
  w.makeExam();
  const L = w.g.LockService;
  const orig = L.getScriptLock;
  let waited = null;
  L.getScriptLock = () => ({ waitLock: (ms) => { waited = ms; throw new Error('Lock timeout'); }, releaseLock: () => {} });
  const me = ok(w.call('xpMe'));
  L.getScriptLock = orig;
  assert.strictEqual(waited, 5000);
  assert.ok(me.bat && !me.nv, 'không có nv lần này');
  assert.ok(nvOf(w).ds.length >= 1, 'lần sau có');
});

t('Soát N-4: ghi chú khi đã chạm trần (0 XP) vẫn đánh dấu "đã thưởng" → hôm sau sửa ghi chú không đếm nhiệm vụ lại', () => {
  const w = withBank(world());
  wrongs(w);
  const g = w.g;
  const key = ok(w.call('notebook')).items[0].key;
  const now = g.Date.now();
  const row = g.xpRowOf_('HS0001', true); const s = g.xpState_(row, now); s.xpNgay = 250; s.xp = 250; g.xpSave_('HS0001', row, s, now);
  ok(w.call('notebookTag', { items: [{ key, ma: 'DOC_DE' }] }));
  ok(w.call('notebookNote', { key, text: 'Đọc sót chữ không trong đề' }));
  nextDay(w);
  const before = taskOf(nvOf(w), 'GHI_CHU');
  ok(w.call('notebookNote', { key, text: 'Đọc sót chữ không, lần sau gạch chân' }));
  const after = taskOf(nvOf(w), 'GHI_CHU');
  assert.strictEqual(after ? after.da : 0, before ? before.da : 0);
});

t('Soát G-2: ô JSON đúng cú pháp nhưng sai cấu trúc → xpMe và bảng lớp vẫn chạy', () => {
  const w = world();
  w.makeExam();
  nvOf(w);
  const g = w.g;
  const sh = g._sheets.ThanhTich._data();
  const col = sh[0].indexOf('Nhiệm vụ (JSON)');
  g._sheets.ThanhTich.getRange(2, col + 1).setValues([[JSON.stringify({ ngay: '2000-01-01', ds: [null, { x: 1 }], lich: { '2026-12-09': null, '2026-12-08': 'abc' } })]]);
  clearCache(g);
  assert.ok(ok(w.call('xpMe')).bat);
  const a = ok(g.call('adminXpLop', { token: w.tTok, lop: '12A1' }));
  assert.ok(a.hocSinh.some((x) => x.id === 'HS0001'));
});

t('Khách hàng: câu sai từ đề thi còn mở, chưa công bố lời giải, không có câu tương tự → không giao SUA_CAU (đề khắc phục không dựng được)', () => {
  const w = withBank(world());
  const eid = ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: 'Đề sau hạn', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'SAU_HAN', ketThuc: '31/12/2030 21:00:00' }, questions: w.qs })).id;
  w.exam(eid, { dung: 3 });
  resetNv(w);
  const nv = nvOf(w);
  assert.ok(!taskOf(nv, 'SUA_CAU'), mas(nv).join(','));
  const fix = w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'MUOI_CAU' });
  assert.ok(!fix.ok, 'đề khắc phục quả thật không dựng được');
  const e2 = w.makeExam('Đề có lời giải');
  w.exam(e2, { dung: 3 });
  const ex = ok(w.g.call('adminGetExam', { token: w.tTok, examId: e2 }));
  ok(w.g.call('adminSaveExam', { token: w.tTok, exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions }));
  clearCache(w.g);
  resetNv(w);
  assert.ok(taskOf(nvOf(w), 'SUA_CAU'), 'đề đã đóng, có lời giải → làm lại được → có SUA_CAU');
  assert.ok(w.call('practiceStart', { kieu: 'KHAC_PHUC', mau: 'MUOI_CAU' }).ok);
});

t('Duyệt 10/12 Q1: ghi chú loại "Đoán mò" vẫn +2 XP nhưng không tính nhiệm vụ Ghi chú; loại khác thì tính', () => {
  const w = withBank(world());
  wrongs(w);
  resetNv(w);
  assert.ok(taskOf(nvOf(w), 'GHI_CHU'));
  const [A, B] = ok(w.call('notebook')).items.map((x) => x.key);
  ok(w.call('notebookTag', { items: [{ key: A, ma: 'DOAN_MO' }, { key: B, ma: 'DOC_DE' }] }));
  const r1 = ok(w.call('notebookNote', { key: A, text: 'tại mình vội quá nên chọn bừa' }));
  assert.strictEqual(congOf(r1.xp).GHI_CHU, 2);
  assert.strictEqual(taskOf(nvOf(w), 'GHI_CHU').da, 0);
  ok(w.call('notebookNote', { key: B, text: 'Đọc sót chữ không trong đề' }));
  assert.strictEqual(taskOf(nvOf(w), 'GHI_CHU').da, 1);
});

t('Duyệt 10/12 Q2: bài yếu cho đề nhanh chỉ đếm câu còn đỏ/vàng từ bài làm nghiêm túc (bấm bừa không đếm)', () => {
  const w = withBank(world());
  const bais = Array.from(new Set(w.g.practiceCandidates_(w.st()).map((c) => c.bai))).filter(Boolean);
  assert.ok(bais.length >= 2, bais.join(','));
  const [b1, b2] = bais;
  const r1 = quick(w, b1, 6);               // nghiêm túc: đúng 6, sai phần còn lại, có XP LUYEN
  assert.ok(congOf(r1.xp).LUYEN, 'bài 1 có XP');
  const r2 = quick(w, b2, 0);               // bấm bừa: sai hết → không XP
  assert.ok(!congOf(r2.xp).LUYEN, 'bài 2 không XP');
  resetNv(w);
  const its = ok(w.call('notebook')).items;
  const nt = its.filter((x) => x.nguon.resultId === r1.id), bb = its.filter((x) => x.nguon.resultId === r2.id);
  assert.ok(nt.length && bb.length > nt.length, 'bài bấm bừa sai nhiều câu hơn: ' + nt.length + ' / ' + bb.length);
  const baiNT = nt[0].bai;
  const nv = nvOf(w);
  const t = taskOf(nv, 'DE_NHANH');
  assert.ok(t, mas(nv).join(','));
  assert.strictEqual(t.goi.bai, baiNT, 'chọn bài làm nghiêm túc, không chọn bài bấm bừa dù sai nhiều hơn');
});

console.log(`\n${passed} kiểm thử đạt.`);
