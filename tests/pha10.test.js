// Test Pha 10 (người làm) — XP và nhân vật đồng hành, phần máy chủ. node tests/pha10.test.js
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
  w.set({ CHO_NHIEM_VU: 'KHONG' }); // Pha 11 có kiểm thử riêng (tests/pha11.test.js); ở đây chỉ kiểm XP gốc của Pha 10
  if (opts.on !== false) w.set({ CHO_THANH_TICH: 'CO' });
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

console.log('Pha 10 — XP và nhân vật (máy chủ):');

t('APP_VERSION hiện hành; features có "xp"; setup tạo ThanhTich, NhatKyXP, LoiThoai (có câu mặc định), cột SoTay "Đã thưởng XP", 2 dòng CaiDat', () => {
  const w = world({ on: false });
  const p = ok(w.g.call('publicConfig'));
  assert.strictEqual(p.version, CUR_VERSION);
  assert.ok(p.features.includes('xp'));
  assert.strictEqual(p.thanhTich, false, 'mặc định tắt');
  ['ThanhTich', 'NhatKyXP', 'LoiThoai'].forEach((n) => assert.ok(w.g._sheets[n], n));
  const n0 = w.table('LoiThoai').length;
  assert.ok(n0 >= 10, 'có câu thoại mặc định');
  w.g.setup();
  assert.strictEqual(w.table('LoiThoai').length, n0, 'chạy lại setup không chép thêm câu thoại');
  assert.ok(w.g._sheets.SoTay._data()[0].includes('Đã thưởng XP'));
  const cd = w.table('CaiDat');
  assert.strictEqual(cd.find((r) => r['Khóa'] === 'CHO_THANH_TICH')['Giá trị'], 'KHONG');
  assert.strictEqual(String(cd.find((r) => r['Khóa'] === 'XP_TOI_DA_NGAY')['Giá trị']), '250');
});

t('TC-10.1 đề 8 câu, làm đủ, 12/30 phút, đúng 8, mục tiêu 7 (chưa có bài → ngưỡng 5) → +20 +8 +15 = 43; ThanhTich và 3 hàng NhatKyXP', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid, { goal: 7 });
  assert.deepStrictEqual(congOf(r.xp), { NOP: 20, DUNG: 8, MUC_TIEU: 15 });
  assert.strictEqual(r.xp.sau - r.xp.truoc, 43);
  assert.strictEqual(r.xp.tinhHuong, 'DAT_MUC_TIEU');
  assert.ok(typeof r.xp.thoai.DAT_MUC_TIEU === 'string' && r.xp.thoai.DAT_MUC_TIEU.length > 0);
  assert.strictEqual(Number(w.tt()['Tổng XP']), 43);
  const log = w.table('NhatKyXP');
  assert.deepStrictEqual(log.map((x) => [x['Loại'], Number(x['XP']), x['Nguồn']]), [['NOP', 20, r.id], ['DUNG', 8, r.id], ['MUC_TIEU', 15, r.id]]);
  assert.strictEqual(r.diem, 10, 'điểm thật không đổi vì XP');
});

t('TC-10.2 trả lời 3/8 câu (< nửa) → không XP, lý do IT_CAU', () => {
  const w = world();
  const r = w.exam(w.makeExam(), { n: 3 });
  assert.deepStrictEqual(r.xp.cong, []);
  assert.strictEqual(r.xp.lyDo, 'IT_CAU');
  assert.strictEqual(w.table('NhatKyXP').length, 0);
});

t('TC-10.3 dùng 9/30 phút (< 1/3) → không XP, lý do IT_GIO; đúng 10 phút → có XP', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid, { phut: 9 });
  assert.deepStrictEqual(r.xp.cong, []);
  assert.strictEqual(r.xp.lyDo, 'IT_GIO');
  const r2 = w.exam(eid, { phut: 10 });
  assert.strictEqual(congOf(r2.xp).NOP, 20);
});

t('Duyệt 10/12: đề thi đúng 2/8 (< 1/3) → không +20, vẫn +2 câu đúng, lý do IT_DUNG, cần 3 câu; đúng 3/8 → có +20', () => {
  const w = world();
  const eid = w.makeExam();
  const r = w.exam(eid, { dung: 2 });
  assert.deepStrictEqual(congOf(r.xp), { DUNG: 2 });
  assert.strictEqual(r.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(r.xp.canDung, 3);
  const r2 = w.exam(eid, { dung: 3 });
  assert.deepStrictEqual(congOf(r2.xp), { NOP: 20, DUNG: 3 });
  assert.ok(!r2.xp.lyDo);
});

t('Duyệt 10/12: đề luyện sai hết → không +10, lý do IT_DUNG, không tính vào 5 đề/ngày', () => {
  const w = withBank(world());
  const r = w.practice({ TN: 6 }, (m) => w.wrong(m)).res;
  assert.ok(!r.xp.cong.some((c) => c.ma === 'LUYEN'));
  assert.strictEqual(r.xp.lyDo, 'IT_DUNG');
  assert.strictEqual(r.xp.canDung, 2);
  const r2 = w.practice({ TN: 6 }, (m, i) => (i < 2 ? w.right(m) : w.wrong(m))).res;
  assert.strictEqual(congOf(r2.xp).LUYEN, 10);
});

t('Duyệt 10/12: ghi chú rác (1–2 từ khác nhau) → 0; ≥ 3 từ khác nhau → +2', () => {
  const w = withBank(world({ clock: false }));
  w.practice({ TN: 5 }, (m) => w.wrong(m));
  const [A, B, C] = ok(w.call('notebook')).items.map((x) => x.key);
  ok(w.call('notebookTag', { items: [{ key: A, ma: 'DOC_DE' }, { key: B, ma: 'DOC_DE' }, { key: C, ma: 'DOC_DE' }] }));
  assert.ok(!ok(w.call('notebookNote', { key: A, text: 'aaaaaaaaaaaa' })).xp);
  assert.ok(!ok(w.call('notebookNote', { key: B, text: 'sai sai sai sai, sai!' })).xp);
  assert.strictEqual(congOf(ok(w.call('notebookNote', { key: C, text: 'quên đổi đơn vị' })).xp).GHI_CHU, 2);
  assert.strictEqual(congOf(ok(w.call('notebookNote', { key: A, text: 'đọc sót chữ không' })).xp).GHI_CHU, 2, 'sửa thành ghi chú thật → được thưởng');
});

t('TC-10.4 lượt 3 của cùng đề → không XP, lý do HET_LUOT_DE (lượt 1, 2 có XP)', () => {
  const w = world();
  const eid = w.makeExam();
  assert.strictEqual(congOf(w.exam(eid).xp).NOP, 20);
  assert.strictEqual(congOf(w.exam(eid).xp).NOP, 20);
  const r3 = w.exam(eid);
  assert.deepStrictEqual(r3.xp.cong, []);
  assert.strictEqual(r3.xp.lyDo, 'HET_LUOT_DE');
});

t('TC-10.5 mục tiêu thấp hơn TB 3 bài gần nhất → có NOP, DUNG, không có MUC_TIEU (mucTieuSan báo ngưỡng); mục tiêu ≥ TB → có', () => {
  const w = world();
  const e1 = w.makeExam('Đề 1'), e2 = w.makeExam('Đề 2'), e3 = w.makeExam('Đề 3');
  w.exam(e1, { dung: 6 }); w.exam(e1, { dung: 6 }); w.exam(e2, { dung: 6 }); // 3 bài 7,5 điểm → TB 7,5
  const r = w.exam(e2, { dung: 8, goal: 7 });
  const c = congOf(r.xp);
  assert.strictEqual(c.NOP, 20); assert.strictEqual(c.DUNG, 8);
  assert.ok(!c.MUC_TIEU, 'mục tiêu 7 < 7,5');
  assert.strictEqual(r.xp.mucTieuSan, 7.5);
  assert.notStrictEqual(r.xp.tinhHuong, 'DAT_MUC_TIEU', 'mục tiêu thấp: không dùng câu "đạt mục tiêu" (có câu nói về XP) khi không có +15');
  const r2 = w.exam(e3, { dung: 8, goal: 9 }); // 3 bài gần nhất 7,5 · 7,5 · 10 → TB 8,33
  assert.strictEqual(congOf(r2.xp).MUC_TIEU, 15);
});

t('TC-10.6 chưa có bài nào: mục tiêu 5 đạt 6,25 → +15; mục tiêu 4 → không (ngưỡng 5)', () => {
  const w = world();
  const r = w.exam(w.makeExam(), { dung: 5, goal: 5 });
  assert.strictEqual(congOf(r.xp).MUC_TIEU, 15);
  const w2 = world();
  const r2 = w2.exam(w2.makeExam(), { dung: 5, goal: 4 });
  assert.ok(!congOf(r2.xp).MUC_TIEU);
});

t('TC-10.7 sáu đề luyện trong một ngày → 5 lần +10, lần 6 = 0 (hetLuot LUYEN)', () => {
  const w = withBank(world());
  const got = [];
  for (let i = 0; i < 6; i++) got.push(congOf(w.practice({ TN: 5 }, (m) => w.right(m)).res.xp).LUYEN || 0);
  assert.deepStrictEqual(got, [10, 10, 10, 10, 10, 0]);
  const last = w.practice({ TN: 5 }, (m) => w.right(m)).res.xp;
  assert.ok(last.hetLuot.includes('LUYEN'));
});

t('TC-10.8 đề luyện trống nộp ngay → 0 XP (IT_CAU); làm đủ nhưng 2/10 phút → 0 (IT_GIO)', () => {
  const w = withBank(world());
  const r = w.practice({ TN: 5 }, () => null, 0).res;
  assert.deepStrictEqual(r.xp.cong, []);
  assert.strictEqual(r.xp.lyDo, 'IT_CAU');
  const r2 = w.practice({ TN: 5 }, (m) => w.right(m), 2).res;
  assert.strictEqual(r2.xp.lyDo, 'IT_GIO');
});

t('TC-10.9 khắc phục: đỏ → vàng +5/câu; cùng ngày vẫn vàng → 0; ngày sau lên xanh → +5; sai về đỏ rồi lên vàng → 0', () => {
  const w = withBank(world({ clock: false }));
  w.practice({ TN: 5 }, (m) => w.wrong(m));
  backdateAll(w, 'KetQuaLuyenTap', 3);
  const X = ok(w.call('notebook')).items[0].key;
  const color = () => ok(w.call('notebook')).items.find((x) => x.key === X).mau;
  const xpX = () => w.table('NhatKyXP').filter((x) => x['Loại'] === 'KHAC_PHUC' && x['Nguồn'] === X).map((x) => Number(x['XP']));
  const one = () => w.submitFix(w.fix(), (q) => w.right(q));
  const r1 = one();
  assert.strictEqual(color(), 'vang');
  assert.deepStrictEqual(xpX(), [5]);
  assert.strictEqual(congOf(r1.xp).KHAC_PHUC, 5 * r1.khacPhuc.filter((x) => x.truoc === 'do' && x.sau === 'vang').length);
  assert.strictEqual(r1.xp.tinhHuong, 'KHAC_PHUC');
  one(); // lần đúng thứ hai cùng ngày
  assert.strictEqual(color(), 'vang');
  assert.deepStrictEqual(xpX(), [5], 'vẫn vàng → không thưởng thêm');
  backdateAll(w, 'KetQuaLuyenTap', 2, 2); // hai lần đúng đó thành hôm kia
  one(); // hôm nay là ngày thứ 2 → xanh
  assert.strictEqual(color(), 'xanh');
  assert.deepStrictEqual(xpX(), [5, 5]);
  // sai lại qua bài luyện thường → đỏ, rồi khắc phục lên vàng → đã từng thưởng tới xanh → 0
  w.practice({ TN: 40 }, (m) => (m === X ? w.wrong(m) : w.right(m)));
  assert.strictEqual(color(), 'do');
  one();
  assert.strictEqual(color(), 'vang');
  assert.deepStrictEqual(xpX(), [5, 5]);
  const sotay = w.table('SoTay').find((r) => r['Khóa câu'] === X);
  assert.deepStrictEqual(JSON.parse(sotay['Đã thưởng XP']), { k: 'xanh' });
});

t('TC-10.10 25 câu khắc phục trong một ngày → chỉ 20 câu được thưởng (100 XP)', () => {
  const w = world();
  const evs = Array.from({ length: 25 }, (_, i) => ({ ma: 'KHAC_PHUC', nguon: 'K' + i }));
  const got = [];
  const r = J(w.g.xpAward_(w.st(), evs, Date.now(), { after: (x) => got.push(...x) }));
  assert.deepStrictEqual(r.cong, [{ ma: 'KHAC_PHUC', xp: 100, so: 20 }]);
  assert.deepStrictEqual(r.hetLuot, ['KHAC_PHUC']);
  assert.strictEqual(got.length, 20, 'chỉ 20 câu được đánh dấu đã thưởng');
  const r2 = J(w.g.xpAward_(w.st(), [{ ma: 'KHAC_PHUC', nguon: 'K99' }], Date.now()));
  assert.deepStrictEqual(r2.cong, []);
});

t('TC-10.11 phân loại lỗi (HS) + ghi chú ≥ 10 ký tự → +2 một lần; ghi chú ngắn, loại do máy đoán → 0', () => {
  const w = withBank(world({ clock: false }));
  w.practice({ TN: 5 }, (m) => w.wrong(m));
  const items = ok(w.call('notebook')).items;
  const [A, B, C] = items.map((x) => x.key);
  // A: chọn loại + ghi chú dài
  ok(w.call('notebookTag', { items: [{ key: A, ma: 'DOC_DE' }] }));
  const n1 = ok(w.call('notebookNote', { key: A, text: 'Đọc sót chữ "không" trong đề' }));
  assert.strictEqual(congOf(n1.xp).GHI_CHU, 2);
  const n2 = ok(w.call('notebookNote', { key: A, text: 'Đọc sót chữ "không" — sửa lại ghi chú' }));
  assert.ok(!n2.xp || !congOf(n2.xp).GHI_CHU, 'sửa ghi chú lần nữa → 0');
  // B: ghi chú ngắn
  ok(w.call('notebookTag', { items: [{ key: B, ma: 'TINH_TOAN' }] }));
  const n3 = ok(w.call('notebookNote', { key: B, text: 'ok  ' }));
  assert.ok(!n3.xp);
  // C: ghi chú trước, không chọn loại (máy đoán) → 0; chọn loại sau → +2 (thưởng ở notebookTag)
  const n4 = ok(w.call('notebookNote', { key: C, text: 'Nhầm công thức tính chu kỳ' }));
  assert.ok(!n4.xp);
  const t5 = ok(w.call('notebookTag', { items: [{ key: C, ma: 'CONG_THUC' }] }));
  assert.strictEqual(congOf(t5.xp).GHI_CHU, 2);
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'GHI_CHU').length, 2);
  // ghi chú chung không bao giờ có XP
  const n6 = ok(w.call('notebookNote', { key: '_CHUNG', text: 'Ghi chú chung khá dài để thử' }));
  assert.ok(!n6.xp);
});

t('TC-10.12 trần ngày: XP_TOI_DA_NGAY = 50, bài 43 rồi bài 43 → bài 2 chỉ nhận 7, chamTran, NhatKyXP ghi "chạm trần ngày"; "abc" → 250', () => {
  const w = world();
  w.set({ XP_TOI_DA_NGAY: '50' });
  const eid = w.makeExam();
  w.exam(eid, { goal: 7 });
  const r = w.exam(eid, { goal: 7 });
  assert.strictEqual(r.xp.sau - r.xp.truoc, 7);
  assert.strictEqual(r.xp.chamTran, true);
  assert.strictEqual(r.xp.homNay, 50);
  const log = w.table('NhatKyXP');
  assert.strictEqual(log[log.length - 1]['Ghi chú'], 'chạm trần ngày');
  const r3 = w.exam(w.makeExam('Đề khác'));
  assert.deepStrictEqual(r3.xp.cong, []);
  assert.strictEqual(r3.xp.tinhHuong, 'CHAM_TRAN');
  w.set({ XP_TOI_DA_NGAY: 'abc' });
  w.g.__MEMO();
  assert.strictEqual(w.g.xpTran_(), 250);
});

t('TC-10.13 qua nửa đêm (giờ VN) bộ đếm ngày về 0; qua thứ Hai xpTuanTruoc = xpTuan cũ; cách 2 tuần → 0', () => {
  const w = world({ clock: false });
  const g = w.g;
  // 2026-12-09 (thứ Tư) 23:30 giờ VN = 16:30 UTC
  const wed = Date.UTC(2026, 11, 9, 16, 30);
  const row = { xp: 500, ngay: '2026-12-09', xpNgay: 120, demNgay: '{"LUYEN":5}', tuan: '2026-12-07', xpTuan: 300, xpTuanTruoc: 10 };
  let s = J(g.xpState_(row, wed));
  assert.strictEqual(s.xpNgay, 120); assert.deepStrictEqual(s.dem, { LUYEN: 5 });
  s = J(g.xpState_(row, wed + 60 * 60000)); // 00:30 thứ Năm
  assert.strictEqual(s.ngay, '2026-12-10'); assert.strictEqual(s.xpNgay, 0); assert.deepStrictEqual(s.dem, {});
  assert.strictEqual(s.xpTuan, 300, 'cùng tuần');
  const mon = Date.UTC(2026, 11, 13, 17, 30); // 00:30 thứ Hai 14/12 giờ VN
  s = J(g.xpState_(row, mon));
  assert.strictEqual(s.tuan, '2026-12-14'); assert.strictEqual(s.xpTuan, 0); assert.strictEqual(s.xpTuanTruoc, 300);
  s = J(g.xpState_(row, mon + 7 * 86400e3));
  assert.strictEqual(s.xpTuanTruoc, 0, 'cách 2 tuần');
  assert.strictEqual(g.xpWeek_(Date.UTC(2026, 11, 13, 16, 59)), '2026-12-07', '23:59 Chủ nhật giờ VN vẫn tuần cũ');
});

t('TC-10.14 công tắc tắt: XP vẫn cộng âm thầm, kết quả không có xp, xpMe {bat:false}, xpChon lỗi; bật lên thấy đủ', () => {
  const w = world({ on: false });
  const r = w.exam(w.makeExam(), { goal: 7 });
  assert.ok(!('xp' in r));
  assert.strictEqual(Number(w.tt()['Tổng XP']), 43);
  assert.deepStrictEqual(ok(w.call('xpMe')), { bat: false });
  assert.deepStrictEqual(ok(w.call('bootstrap')).xp, { bat: false });
  assert.ok(/đang tắt/.test(err(w.call('xpChon', { nhanVat: 'meo' }))));
  w.set({ CHO_THANH_TICH: 'CO' });
  const m = ok(w.call('xpMe'));
  assert.strictEqual(m.bat, true); assert.strictEqual(m.xp, 43); assert.strictEqual(m.cap, 1); assert.strictEqual(m.homNay, 43);
  assert.deepStrictEqual(m.nguong, [0, 150, 390, 810, 1410, 2190, 3300, 4800, 6990, 10000]);
  assert.ok(Array.isArray(m.thoai.CHAO) && m.thoai.CHAO.length >= 1);
  assert.strictEqual(ok(w.g.call('publicConfig')).thanhTich, true);
});

t('TC-10.15 xpChon: mã lạ → lỗi; mã hợp lệ → lưu, XP giữ nguyên, có câu CHON', () => {
  const w = world();
  w.exam(w.makeExam());
  assert.ok(/không hợp lệ/.test(err(w.call('xpChon', { nhanVat: 'rong' }))));
  const c = ok(w.call('xpChon', { nhanVat: 'meo' }));
  assert.strictEqual(c.nhanVat, 'meo');
  assert.ok(c.cau.length > 0);
  const m = ok(w.call('xpMe'));
  assert.strictEqual(m.nhanVat, 'meo'); assert.strictEqual(m.xp, 28);
  ok(w.call('xpChon', { nhanVat: 'tuTien' }));
  assert.strictEqual(ok(w.call('xpMe')).xp, 28);
  assert.strictEqual(w.table('ThanhTich').length, 1, 'mỗi em một hàng');
});

t('TC-10.16 nộp lại cùng lượt (bấm 2 lần) → XP chỉ cộng một lần; mất đệm att_ vẫn không cộng lần 2 (khóa xpo_)', () => {
  const w = world();
  const eid = w.makeExam();
  const s = ok(w.call('startExam', { examId: eid }));
  const ans = {}; s.questions.forEach((q) => { ans[q.stt] = w.qs[q.stt - 1].dapAn; });
  w.g._tua(12 * 60000);
  const r1 = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  const r2 = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  assert.strictEqual(r2.id, r1.id); assert.ok(!r2.xp);
  Object.keys(w.g._cache).forEach((k) => { if (/^att_/.test(k)) delete w.g._cache[k]; });
  const r3 = ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }));
  assert.deepStrictEqual(r3.xp.cong, [], 'lượt này đã được cộng');
  assert.strictEqual(Number(w.tt()['Tổng XP']), 28);
});

t('TC-10.17 tính XP lỗi (trang ThanhTich hỏng) → nộp bài vẫn thành công, KetQua có hàng, kết quả không có xp', () => {
  const w = world();
  const eid = w.makeExam();
  w.g.xpRowOf_ = () => { throw new Error('trang tính hỏng'); };
  const r = w.exam(eid);
  assert.strictEqual(r.diem, 10);
  assert.ok(!r.xp);
  assert.strictEqual(w.table('KetQua').filter((x) => x['Mã bài'] === r.id).length, 1);
});

t('TC-10.18 adminXpLop: chỉ giáo viên; sắp theo XP tuần; không trả PIN/email', () => {
  const w = world();
  w.exam(w.makeExam());
  assert.ok(/AUTH|quyền|giáo viên/i.test(err(w.call('adminXpLop', { lop: '12A1' }))));
  const d = ok(w.g.call('adminXpLop', { token: w.tTok, lop: '12A1' }));
  assert.strictEqual(d.bat, true); assert.strictEqual(d.tran, 250);
  assert.ok(d.soCauThoai >= 10);
  assert.strictEqual(d.hocSinh[0].id, 'HS0001'); assert.strictEqual(d.hocSinh[0].xpTuan, 28);
  const s = JSON.stringify(d);
  assert.ok(!/pin|email|ngaySinh/i.test(s), s);
});

t('TC-10.19 cấp theo ngưỡng (149/150, 9999/10000, 25000); trùng ngưỡng với assets/js/nhan-vat.js (nếu đã có)', () => {
  const g = world({ clock: false }).g;
  const L = (x) => g.xpLevel_(x);
  assert.deepStrictEqual([L(0), L(149), L(150), L(389), L(390), L(9999), L(10000), L(25000)], [1, 1, 2, 2, 3, 9, 10, 10]);
  const f = path.join(__dirname, '..', 'assets', 'js', 'nhan-vat.js');
  if (fs.existsSync(f)) {
    const NV = require(f);
    assert.deepStrictEqual(NV.NGUONG, J(g.XP_CAP));
    assert.deepStrictEqual(Object.keys(NV.HUONG), J(g.XP_HUONG));
  }
});

t('LoiThoai: giáo viên tắt câu (Bật = KHONG) và câu theo hướng riêng; trang trống → câu mặc định', () => {
  const w = world({ clock: false });
  const g = w.g;
  const all = J(g.xpLines_('meo', 'CHAO'));
  assert.ok(all.length >= 1);
  // thay toàn bộ CHAO: 1 câu tắt, 1 câu cho meo, 1 câu cho tinhTu
  const d = g._sheets.LoiThoai._data();
  const keep = d.filter((r, i) => i === 0 || r[1] !== 'CHAO');
  keep.push(['TAT_CA', 'CHAO', 'Câu đã tắt', 'KHONG'], ['meo', 'CHAO', 'Meo meo {ten}', ''], ['tinhTu', 'CHAO', 'Câu của Tinh tú', 'CO']);
  d.length = 0; keep.forEach((r) => d.push(r));
  Object.keys(g._cache).forEach((k) => delete g._cache[k]); g.__MEMO();
  assert.deepStrictEqual(J(g.xpLines_('meo', 'CHAO')), ['Meo meo {ten}']);
  assert.deepStrictEqual(J(g.xpLines_('tinhTu', 'CHAO')), ['Câu của Tinh tú']);
  assert.ok(J(g.xpLines_('luongTu', 'CHAO')).length >= 1, 'không có câu riêng → câu mặc định');
});

t('Soát N-1: hai lần lưu ghi chú chồng nhau của cùng một câu → chỉ +2 một lần (kiểm lại trong khóa)', () => {
  const w = withBank(world({ clock: false }));
  w.practice({ TN: 5 }, (m) => w.wrong(m));
  const A = ok(w.call('notebook')).items[0].key;
  ok(w.call('notebookTag', { items: [{ key: A, ma: 'DOC_DE' }] }));
  // Lần lưu thứ hai chạy xen vào đúng lúc lần thứ nhất đã kiểm điều kiện (ngoài khóa) và đang chờ khóa
  const g = w.g, realLock = g.withLock_;
  // khóa thứ 1 của notebookNote = ghi chữ; khóa thứ 2 = cộng XP (sau khi đã kiểm "chưa thưởng" ở ngoài khóa)
  let inner = null, calls = 0;
  g.withLock_ = function (fn) {
    if (++calls === 2) { g.withLock_ = realLock; inner = w.call('notebookNote', { key: A, text: 'Lần lưu thứ hai chen vào' }); }
    return realLock(fn);
  };
  const outer = ok(w.call('notebookNote', { key: A, text: 'Đọc sót chữ "không" trong đề' }));
  g.withLock_ = realLock;
  const got = [outer.xp, ok(inner).xp].filter((x) => x && congOf(x).GHI_CHU).length;
  assert.strictEqual(got, 1, 'chỉ một lần được +2');
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'GHI_CHU').length, 1);
});

console.log(`\n${passed} kiểm thử đạt.`);
