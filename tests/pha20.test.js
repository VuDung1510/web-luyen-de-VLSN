// Pha 20 (B1, B2) — phía máy chủ. node tests/pha20.test.js — đặc tả docs/spec/pha-20-don-giao-dien.md
const assert = require('assert');
const { createContext } = require('./gas-shim');
const { APP_VERSION } = require('./version');
const K = require('./fixtures/kho-gia');

function t(name, fn) {
  try { fn(); console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 7).join('\n    ')); process.exitCode = 1; }
}
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const err = (r) => { assert.ok(!r.ok, 'phải báo lỗi'); return r.error; };

// Code.gs tính "Số giây" bằng Date của chính nó → thay Date trong vm để tua giờ (như tests/pha9-kiem-thu.test.js).
function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}


/** Lớp thử: kho giả, n câu của một bài vào luyện tập; hàm lam(đề, đáp án) nộp một đề thi cho em. */
function world(o) {
  o = o || {};
  const g = createContext({ quiet: true }); patchClock(g); g.setup();
  const k = K.install(g, { rows: o.rows, missingImages: 0 });
  K.setSetting(g, { CHO_LUYEN_TAP: 'CO' });
  const pw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const tTok = ok(g.call('loginAdminPassword', { password: pw })).token;
  const w = { g, k, tTok };
  w.call = (a, b) => g.call(a, Object.assign({ token: tTok }, b));
  w.maKho = ok(w.call('adminBankList', { filter: {}, page: 1, size: 100 })).items;
  w.hs = ok(g.call('listStudentsInClass', { lop: '12A1' }))[0];
  w.tok = ok(g.call('loginPin', { studentId: w.hs.id, pin: '0101' })).token;
  w.em = (a, b) => g.call(a, Object.assign({ token: w.tok }, b));
  w.de = (n, exam) => ok(w.call('adminSaveExam', {
    exam: Object.assign({ tieuDe: 'Đề thử', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'SAU_HAN', ketThuc: '' }, exam),
    questions: Array.from({ length: n }, (_, i) => ({ loai: 'TN', noiDung: `Câu tự soạn ${exam && exam.tieuDe || ''} số ${i + 1}`, A: 'a', B: 'b', C: 'c', D: 'd', dapAn: 'A', loiGiai: 'Lời giải.' }))
  })).id;
  w.lam = (id, dapAn) => {
    const s = ok(w.em('startExam', { examId: id }));
    g._tua(6 * 60000);
    const answers = {}; s.questions.forEach((q) => { answers[q.stt] = dapAn(q); });
    return ok(w.em('submitExam', { attemptToken: s.attemptToken, answers }));
  };
  w.dong = (id) => { const d = ok(w.call('adminGetExam', { examId: id })); ok(w.call('adminSaveExam', { exam: Object.assign({}, d.exam, { trangThai: 'DONG' }), questions: d.questions })); };
  w.sua = () => { const a = ok(w.em('practiceMeta')).suaCau, b = ok(w.em('notebook')).suaCau; assert.deepStrictEqual(b, a, 'notebook và practiceMeta phải khớp'); return JSON.parse(JSON.stringify(a)); };
  return w;
}

console.log('B1 — Sửa câu sai');
t('TC-20.8a chưa sai câu nào: suaCau toàn 0; bấm bắt đầu thì báo lỗi rõ, không tạo đề', () => {
  const w = world();
  assert.deepStrictEqual(w.sua(), { san: 0, cho: 0, mai: 0, tuongTu: false });
  err(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }));
});
t('TC-20.8b đề đang mở: câu sai đang chờ (cho); đóng đề: làm lại được ngay (san); đề chỉ toàn câu em từng sai', () => {
  const w = world(), id = w.de(7, { tieuDe: 'A' });
  w.lam(id, () => 'B');
  assert.deepStrictEqual(w.sua(), { san: 0, cho: 7, mai: 0, tuongTu: false });
  assert.match(err(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' })), /Chưa đủ câu để ôn/);
  w.dong(id);
  assert.deepStrictEqual(w.sua(), { san: 7, cho: 0, mai: 0, tuongTu: false });
  const s = ok(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }));
  assert.strictEqual(s.questions.length, 5); assert.strictEqual(s.exam.tieuDe, 'Sửa câu sai'); assert.strictEqual(s.durationSec, 7 * 60);
  assert.ok(s.questions.every((q) => /Câu tự soạn A/.test(q.noiDung)) && s.questions.every((q) => q.dapAn === undefined && q.loiGiai === undefined));
  assert.strictEqual(s.thongBao.length, 0);
});
t('TC-20.8c đề không bao giờ công bố lời giải: không hứa "đang chờ"', () => {
  const w = world(), id = w.de(3, { tieuDe: 'B', hienLoiGiai: 'KHONG' });
  w.lam(id, () => 'B'); w.dong(id);
  assert.deepStrictEqual(w.sua(), { san: 0, cho: 0, mai: 0, tuongTu: false });
});
t('TC-20.8d làm đúng lại thì số câu giảm dần: đúng hôm nay thì để mai, đúng thêm một ngày nữa thì hết', () => {
  const w = world(), id = w.de(2, { tieuDe: 'C' });
  w.lam(id, () => 'B'); w.dong(id);
  const lam = () => {
    const s = ok(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' })); w.g._tua(5 * 60000);
    const answers = {}; s.questions.forEach((q) => { answers[q.stt] = 'A'; });
    ok(w.em('submitExam', { attemptToken: s.attemptToken, answers }));
  };
  assert.strictEqual(w.sua().san, 2); lam(); assert.deepStrictEqual(w.sua(), { san: 0, cho: 0, mai: 2, tuongTu: false }, 'vừa làm đúng hôm nay thì để hôm khác');
  assert.match(err(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' })), /Hôm nay em đã sửa hết/);
  w.g._tua(26 * 3600000); w.tok = ok(w.g.call('loginPin', { studentId: w.hs.id, pin: '0101' })).token;
  assert.strictEqual(w.sua().san, 2, 'hôm sau vàng lại cần sửa');
  lam(); assert.deepStrictEqual(w.sua(), { san: 0, cho: 0, mai: 0, tuongTu: false }, 'xanh thì hết');
});
t('TC-20.8e có câu cùng bài trong kho luyện tập: tuongTu = true, đủ 5 câu dù chưa có câu nào làm lại được', () => {
  const w = world();
  const tn = w.maKho.filter((x) => x.loai === 'TN' && !x.loi);
  const bai = Object.keys(tn.reduce((m, x) => { m[x.bai] = (m[x.bai] || 0) + 1; return m; }, {})).sort((a, b) => tn.filter((x) => x.bai === b).length - tn.filter((x) => x.bai === a).length)[0];
  const cung = tn.filter((x) => x.bai === bai).map((x) => x.maKho);
  assert.ok(cung.length >= 3, 'kho giả cần ≥ 3 câu cùng bài');
  const q = ok(w.call('adminBankToQuestions', { maKho: [cung[0]] })).questions;
  const id = ok(w.call('adminSaveExam', { exam: { tieuDe: 'D', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'SAU_HAN' }, questions: q })).id;
  ok(w.call('adminPracticeSync', { mode: 'them', maKho: cung.slice(1) }));
  w.lam(id, () => (q[0].dapAn === 'A' ? 'B' : 'A'));
  const s = w.sua(); assert.deepStrictEqual(s, { san: 0, cho: 1, mai: 0, tuongTu: true });
  const p = ok(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }));
  assert.ok(p.questions.length >= 1 && p.questions.length <= 5);
});
t('TC-20.8f mẫu cũ ON_NHANH, MUOI_CAU vẫn nhận; tắt Sổ tay thì suaCau = null và "Luyện câu đã sai" vẫn chạy', () => {
  const w = world(), id = w.de(6, { tieuDe: 'E' });
  w.lam(id, () => 'B'); w.dong(id);
  ['ON_NHANH', 'MUOI_CAU'].forEach((mau) => assert.ok(ok(w.em('practiceStart', { kieu: 'KHAC_PHUC', mau })).questions.length));
  ok(w.call('adminSaveSettings', { settings: { BAT_SO_TAY: 'KHONG' } }));
  const m = ok(w.em('practiceMeta')); assert.strictEqual(m.suaCau, null); assert.strictEqual(m.soCauSai, 6);
  assert.strictEqual(ok(w.em('practiceStart', { kieu: 'CAU_SAI' })).questions.length, 6);
});

console.log('B2 — mục lục kho chia khối');
const docKho = (w) => w.g._stats.openById; // số lần mở Sheet kho
t('TC-20.9a kho 13 000 câu đủ đáp án: nhớ tạm được, lần sau không đọc Sheet kho; kết quả giống lần đọc thẳng', () => {
  const w = world({ rows: K.bigRows(13000) });
  const c1 = ok(w.call('adminBankMeta', { refresh: true }));
  assert.ok(!c1.canhBao.some((c) => /quá lớn/.test(c)), c1.canhBao.join());
  const f = { filter: { tuKhoa: 'a' }, page: 3, size: 50 };
  const thang = JSON.parse(JSON.stringify(w.g.bankUnpack_(w.g.bankBuildIndex_()).rows));
  w.g.__MEMO && w.g.__MEMO(); w.g._resetStats();
  const l = ok(w.call('adminBankList', f)); assert.strictEqual(docKho(w), 0, 'còn đọc Sheet kho'); assert.ok(l.items.length);
  const dem = JSON.parse(JSON.stringify(w.g.bankIndex_().rows)); assert.deepStrictEqual(dem, thang);
  assert.ok(Object.keys(w.g._cache).some((k) => /^bk2_/.test(k)), 'phải có từ 2 khối');
});
t('TC-20.9b mất một mảnh, hoặc khối của lần đọc khác: đọc lại kho, không trả danh sách thiếu', () => {
  const w = world({ rows: K.bigRows(13000) }); ok(w.call('adminBankMeta', { refresh: true }));
  const tong = ok(w.call('adminBankList', { filter: {}, page: 1, size: 10 })).tong;
  const khoa = Object.keys(w.g._cache).filter((k) => k === 'bk2_' + w.g._cache.bankgen.v + '_0')[0]; assert.ok(khoa, 'không thấy khối: ' + Object.keys(w.g._cache).filter((k) => /^bk/.test(k)).slice(0, 5)); delete w.g._cache[khoa]; w.g.__MEMO();
  w.g._resetStats(); assert.strictEqual(ok(w.call('adminBankList', { filter: {}, page: 1, size: 10 })).tong, tong); assert.ok(docKho(w) > 0, 'phải đọc lại kho');
  const dau = JSON.parse(w.g.bankSplit_(w.g.bankBuildIndex_()).dau), sp = w.g.bankSplit_(w.g.bankBuildIndex_());
  assert.strictEqual(w.g.bankJoin_(dau, dau.id, (i) => sp.khoi[i - 1]), null, 'khối lệch lần đọc');
  assert.ok(w.g.bankJoin_(JSON.parse(sp.dau), dau.id, (i) => sp.khoi[i - 1]));
});
t('TC-20.9c kho nhỏ, kho rỗng vẫn chạy', () => {
  const w = world(); assert.ok(ok(w.call('adminBankMeta')).tong > 0);
  const sp = w.g.bankSplit_({ v: 3, id: 'x', g: '', docLuc: '', d: {}, r: [], x: [] });
  assert.deepStrictEqual(sp.khoi.length, 0); assert.ok(w.g.bankJoin_(JSON.parse(sp.dau), 'x', () => null));
});
t('index.html và admin.html: mọi file assets có cùng số bản ?v=', () => {
  const fs = require('fs'), path = require('path'), v = new Set();
  ['index.html', 'admin.html'].forEach((f) => {
    const m = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').match(/"assets\/(js|css)\/[^"]+"/g); assert.ok(m.length >= 7);
    m.forEach((x) => { const k = x.match(/\?v=(\d+)"$/); assert.ok(k, f + ': ' + x + ' thiếu ?v='); v.add(k[1]); });
  });
  assert.strictEqual(v.size, 1, 'số bản lệch: ' + [...v].join(', '));
});
t('Cấu hình: có tính năng suaCau, đúng phiên bản', () => {
  const p = ok(world().g.call('publicConfig')); assert.strictEqual(p.version, APP_VERSION); assert.ok(p.features.includes('suaCau'));
});
